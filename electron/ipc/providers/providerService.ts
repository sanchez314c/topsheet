import fs from 'fs'
import os from 'os'
import path from 'path'
import { AIProvider, AIModel, SUPPORTED_PROVIDERS, FALLBACK_MODELS } from './types'

// ── Credential resolution ────────────────────────────────────────────────────
// Order: in-app settings override > env var > empty
// Settings overrides live in ~/.config/topsheet/settings.json under `apiKeys` + `baseUrls`.

const SETTINGS_FILE = path.join(os.homedir(), '.config', 'topsheet', 'settings.json')

interface SettingsOverrides {
  apiKeys?: Record<string, string>
  baseUrls?: Record<string, string>
}

function readOverrides(): SettingsOverrides {
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as SettingsOverrides
    return {
      apiKeys: parsed.apiKeys ?? {},
      baseUrls: parsed.baseUrls ?? {},
    }
  } catch {
    return { apiKeys: {}, baseUrls: {} }
  }
}

export function resolveApiKey(providerId: string): string | null {
  return resolveApiKeyWithSource(providerId).key
}

export type KeySource = 'override' | 'env' | 'oauth-file' | 'none'

export function resolveApiKeyWithSource(providerId: string): { key: string | null; source: KeySource } {
  const { apiKeys } = readOverrides()
  const override = apiKeys?.[providerId]
  if (override && override.trim().length > 0) return { key: override.trim(), source: 'override' }

  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) return { key: null, source: 'none' }

  if (providerId === 'claude-max') {
    const envTok = process.env.CLAUDE_CODE_OAUTH_TOKEN
    if (envTok && envTok.trim().length > 0) return { key: envTok.trim(), source: 'env' }
    const fileTok = resolveClaudeMaxOAuthFromFile()
    if (fileTok) return { key: fileTok, source: 'oauth-file' }
    return { key: null, source: 'none' }
  }

  const envVal = process.env[provider.envKey]
  if (envVal && envVal.trim().length > 0) return { key: envVal.trim(), source: 'env' }

  // Ollama is local — no token required
  if (provider.authType === 'none') return { key: 'local', source: 'none' }
  return { key: null, source: 'none' }
}

export function maskKey(key: string | null): string {
  if (!key || key.length === 0) return ''
  if (key.length <= 8) return '••••••••'
  const head = key.slice(0, 4)
  const tail = key.slice(-4)
  return `${head}${'•'.repeat(Math.max(8, key.length - 8))}${tail}`
}

let cachedClaudeMaxToken: { token: string; expiresAt: number } | null = null
function resolveClaudeMaxOAuthFromFile(): string | null {
  if (cachedClaudeMaxToken && Date.now() < cachedClaudeMaxToken.expiresAt) {
    return cachedClaudeMaxToken.token
  }
  try {
    const credsPath = path.join(os.homedir(), '.claude', '.credentials.json')
    const creds = JSON.parse(fs.readFileSync(credsPath, 'utf-8')) as {
      claudeAiOauth?: { accessToken?: string; expiresAt?: number }
    }
    const token = creds.claudeAiOauth?.accessToken
    const expiresAt = creds.claudeAiOauth?.expiresAt ?? Date.now() + 3600_000
    if (token) {
      cachedClaudeMaxToken = { token, expiresAt }
      return token
    }
  } catch { /* file not found or malformed */ }
  return null
}

export function resolveBaseUrl(providerId: string): string | null {
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) return null

  const { baseUrls } = readOverrides()
  const override = baseUrls?.[providerId]
  if (override && override.trim().length > 0) return override.trim().replace(/\/$/, '')

  if (provider.baseUrlEnvKey) {
    const envVal = process.env[provider.baseUrlEnvKey]
    if (envVal && envVal.trim().length > 0) return envVal.trim().replace(/\/$/, '')
  }

  return provider.defaultBaseUrl.replace(/\/$/, '')
}

// ── Auth header construction ─────────────────────────────────────────────────
export function buildAuthHeaders(providerId: string, key: string | null): Record<string, string> {
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider || !key) return {}

  switch (provider.authType) {
    case 'bearer':
      return { Authorization: `Bearer ${key}` }
    case 'x-api-key':
      return {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      }
    case 'oauth-bearer':
      return {
        Authorization: `Bearer ${key}`,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'oauth-2025-04-20',
      }
    case 'none':
      return {}
    default:
      return {}
  }
}

// ── Model fetching ───────────────────────────────────────────────────────────
interface RawModelEntry {
  id?: string
  name?: string
  modelId?: string
  displayName?: string
  context_window?: number
  context_length?: number
  max_context_length?: number
  inputTokenLimit?: number
  outputTokenLimit?: number
  description?: string
  active?: boolean
}

async function fetchModelsGeneric(providerId: string): Promise<AIModel[]> {
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) return []

  const key = resolveApiKey(providerId)
  const baseUrl = resolveBaseUrl(providerId)
  if (!baseUrl) return FALLBACK_MODELS[providerId] ?? []

  // Anthropic (API) requires x-api-key; OpenRouter models is public
  if (!key && provider.authType !== 'none' && providerId !== 'openrouter') {
    return FALLBACK_MODELS[providerId] ?? []
  }

  try {
    const url = `${baseUrl}${provider.modelsPath}`
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (key) Object.assign(headers, buildAuthHeaders(providerId, key))

    const response = await fetch(url, { headers })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    // Ollama /api/tags returns { models: [{ name, ... }] }
    if (providerId === 'ollama') {
      const data = await response.json() as { models?: Array<{ name?: string; size?: number }> }
      const models = (data.models ?? [])
        .filter(m => typeof m.name === 'string')
        .map(m => ({ id: m.name as string, name: m.name as string }))
        .sort((a, b) => a.id.localeCompare(b.id))
      return models.length > 0 ? models : FALLBACK_MODELS.ollama
    }

    // HuggingFace returns array at root
    if (providerId === 'huggingface') {
      const data = await response.json() as RawModelEntry[]
      const list = Array.isArray(data) ? data : []
      const models = list
        .filter(m => typeof m.modelId === 'string' || typeof m.id === 'string')
        .slice(0, 100)
        .map(m => {
          const id = (m.modelId ?? m.id) as string
          return { id, name: id }
        })
        .sort((a, b) => a.id.localeCompare(b.id))
      return models.length > 0 ? models : FALLBACK_MODELS.huggingface
    }

    // Anthropic API + Claude Max: may 404 if endpoint not available — fall back
    if (providerId === 'anthropic-api' || providerId === 'claude-max') {
      const data = await response.json() as { data?: RawModelEntry[] }
      const list = data.data ?? []
      const models = list
        .filter(m => typeof m.id === 'string')
        .map(m => ({
          id: m.id as string,
          name: (m.displayName ?? m.id) as string,
          contextWindow: m.context_window ?? 200000,
        }))
        .sort((a, b) => a.id.localeCompare(b.id))
      return models.length > 0 ? models : (FALLBACK_MODELS[providerId] ?? [])
    }

    // Standard OpenAI-compatible: { data: [{ id, ... }] }
    const data = await response.json() as { data?: RawModelEntry[] }
    const list = data.data ?? []
    const models = list
      .filter(m => typeof m.id === 'string' && m.active !== false)
      .map(m => ({
        id: m.id as string,
        name: (m.displayName ?? m.id) as string,
        contextWindow: m.context_window ?? m.context_length ?? m.max_context_length,
      }))
      .sort((a, b) => a.id.localeCompare(b.id))

    return models.length > 0 ? models : (FALLBACK_MODELS[providerId] ?? [])
  } catch (error) {
    console.error(`Error fetching ${providerId} models:`, (error as Error).message)
    return FALLBACK_MODELS[providerId] ?? []
  }
}

export async function getAvailableProviders(): Promise<AIProvider[]> {
  const providers: AIProvider[] = []

  for (const provider of SUPPORTED_PROVIDERS) {
    const { key, source } = resolveApiKeyWithSource(provider.id)
    const available = provider.authType === 'none' ? true : !!key
    const resolvedBaseUrl = resolveBaseUrl(provider.id) ?? provider.defaultBaseUrl

    let models: AIModel[] = []
    if (available) {
      models = await fetchModelsGeneric(provider.id)
    }

    providers.push({
      ...provider,
      available,
      models,
      keySource: source,
      maskedKey: maskKey(key),
      resolvedBaseUrl,
    })
  }

  return providers
}

export async function refreshProviderModels(providerId: unknown): Promise<AIModel[]> {
  if (typeof providerId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerId)) return []
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) return []

  const key = resolveApiKey(providerId)
  if (!key && provider.authType !== 'none') return []

  return fetchModelsGeneric(providerId)
}
