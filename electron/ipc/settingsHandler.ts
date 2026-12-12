import { ipcMain, BrowserWindow } from 'electron'
import { getAvailableProviders, refreshProviderModels } from './providers/providerService'
import { callLLM } from './providers/llmService'
import fs from 'fs/promises'
import path from 'path'

// Simple file-based settings storage
const SETTINGS_FILE = path.join(process.env.HOME || '', '.config', 'topsheet', 'settings.json')
const HISTORY_DIR = path.join(process.env.HOME || '', '.config', 'topsheet', 'history')

interface Settings {
  providerId: string
  modelId: string
  temperature: number
  maxTokens: number
  // New settings for enhanced features
  theme: 'dark' | 'light'
  fontSize: number
  customPromptAddition: string
  zoomLevel: number
  // Per-provider overrides (Universal API Provider Stack)
  apiKeys: Record<string, string>
  baseUrls: Record<string, string>
}

interface HistoryItem {
  id: string
  filename: string
  transcript: string
  topsheet: string
  processedAt: string
  provider: string
  model: string
}

// Allowed setting keys and their validators — prevents arbitrary key/value injection
const SETTINGS_VALIDATORS: Record<keyof Settings, (v: unknown) => boolean> = {
  providerId: (v) => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(v as string),
  modelId: (v) => typeof v === 'string' && /^[a-zA-Z0-9._:\/-]{1,128}$/.test(v as string),
  temperature: (v) => typeof v === 'number' && (v as number) >= 0 && (v as number) <= 2,
  maxTokens: (v) => typeof v === 'number' && Number.isInteger(v as number) && (v as number) >= 1 && (v as number) <= 200000,
  theme: (v) => v === 'dark' || v === 'light',
  fontSize: (v) => typeof v === 'number' && Number.isInteger(v as number) && (v as number) >= 8 && (v as number) <= 32,
  customPromptAddition: (v) => typeof v === 'string' && (v as string).length <= 4096,
  zoomLevel: (v) => typeof v === 'number' && (v as number) >= -3 && (v as number) <= 5,
  apiKeys: (v) => isStringRecord(v),
  baseUrls: (v) => isStringRecord(v),
}

function isStringRecord(v: unknown): boolean {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false
  for (const [k, val] of Object.entries(v)) {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(k)) return false
    if (typeof val !== 'string' || val.length > 8192) return false
  }
  return true
}

function validateSettingsPartial(input: unknown): Partial<Settings> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('Invalid settings format')
  }
  const validated: Partial<Settings> = {}
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    const validator = SETTINGS_VALIDATORS[key as keyof Settings]
    if (!validator) continue // silently skip unknown keys
    if (!validator(value)) {
      throw new Error(`Invalid value for setting: ${key}`)
    }
    (validated as Record<string, unknown>)[key] = value
  }
  return validated
}

const DEFAULT_SETTINGS: Settings = {
  providerId: 'zai',
  modelId: 'glm-4.7',
  temperature: 0.7,
  maxTokens: 16000,
  theme: 'dark',
  fontSize: 14,
  customPromptAddition: '',
  zoomLevel: 0,
  apiKeys: {},
  baseUrls: {},
}

async function ensureSettingsDir() {
  const dir = path.dirname(SETTINGS_FILE)
  try {
    await fs.mkdir(dir, { recursive: true })
  } catch (e) {
    // Directory might already exist
  }
}

async function loadSettings(): Promise<Settings> {
  try {
    await ensureSettingsDir()
    const data = await fs.readFile(SETTINGS_FILE, 'utf-8')
    return { ...DEFAULT_SETTINGS, ...JSON.parse(data) }
  } catch (e) {
    return DEFAULT_SETTINGS
  }
}

async function saveSettings(settings: Partial<Settings>): Promise<Settings> {
  await ensureSettingsDir()
  const current = await loadSettings()
  const updated = { ...current, ...settings }
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(updated, null, 2))
  return updated
}

export function setupSettingsHandlers() {
  // Get all available providers with their models
  ipcMain.handle('providers:getAll', async () => {
    try {
      return await getAvailableProviders()
    } catch (error) {
      console.error('Error getting providers:', error)
      throw error
    }
  })

  // Refresh models for a specific provider
  ipcMain.handle('providers:refreshModels', async (_event, providerId: unknown) => {
    try {
      return await refreshProviderModels(providerId)
    } catch (error) {
      console.error('Error refreshing models:', error)
      throw error
    }
  })

  // Get current settings
  ipcMain.handle('settings:getAll', async () => {
    return await loadSettings()
  })

  // Update settings — validate all fields before writing
  ipcMain.handle('settings:update', async (_event, settings: unknown) => {
    const validated = validateSettingsPartial(settings)
    return await saveSettings(validated)
  })

  // Get a specific setting — only allow known keys
  ipcMain.handle('settings:get', async (_event, key: unknown) => {
    if (typeof key !== 'string' || !(key in SETTINGS_VALIDATORS)) return undefined
    const settings = await loadSettings()
    return settings[key as keyof Settings]
  })

  // Set a specific setting — validate key and value before writing
  ipcMain.handle('settings:set', async (_event, key: unknown, value: unknown) => {
    if (typeof key !== 'string' || !(key in SETTINGS_VALIDATORS)) {
      throw new Error('Invalid setting key')
    }
    const validator = SETTINGS_VALIDATORS[key as keyof Settings]
    if (!validator(value)) {
      throw new Error(`Invalid value for setting: ${key}`)
    }
    await saveSettings({ [key]: value } as Partial<Settings>)
  })

  // Per-provider credential + base URL setters (merge-safe vs settings:update replace)
  ipcMain.handle('providers:setKey', async (_event, providerId: unknown, key: unknown) => {
    if (typeof providerId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerId)) return false
    if (typeof key !== 'string' || key.length > 8192) return false
    const current = await loadSettings()
    const apiKeys = { ...current.apiKeys }
    if (key.trim().length === 0) {
      delete apiKeys[providerId]
    } else {
      apiKeys[providerId] = key
    }
    await saveSettings({ apiKeys })
    return true
  })

  ipcMain.handle('providers:setBaseUrl', async (_event, providerId: unknown, baseUrl: unknown) => {
    if (typeof providerId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerId)) return false
    if (typeof baseUrl !== 'string' || baseUrl.length > 2048) return false
    const current = await loadSettings()
    const baseUrls = { ...current.baseUrls }
    if (baseUrl.trim().length === 0) {
      delete baseUrls[providerId]
    } else {
      baseUrls[providerId] = baseUrl
    }
    await saveSettings({ baseUrls })
    return true
  })

  // Test provider connection — validate inputs before passing to callLLM
  ipcMain.handle('providers:test', async (_event, providerId: unknown, modelId: unknown) => {
    try {
      if (!SETTINGS_VALIDATORS.providerId(providerId)) {
        return { success: false, error: 'Invalid provider ID' }
      }
      if (!SETTINGS_VALIDATORS.modelId(modelId)) {
        return { success: false, error: 'Invalid model ID' }
      }
      const result = await callLLM({
        providerId: providerId as string,
        modelId: modelId as string,
        prompt: 'Say "Connection successful!" in exactly those words.',
        maxTokens: 50,
        temperature: 0,
      })
      return { success: true, response: result.content }
    } catch (error) {
      return { success: false, error: (error as Error).message }
    }
  })

  // History management
  ipcMain.handle('history:save', async (_event, item: unknown) => {
    try {
      // Validate the incoming item structure
      if (typeof item !== 'object' || item === null || Array.isArray(item)) {
        console.error('history:save: invalid item structure')
        return false
      }
      const h = item as Record<string, unknown>
      if (typeof h.id !== 'string' || typeof h.filename !== 'string' ||
          typeof h.transcript !== 'string' || typeof h.topsheet !== 'string' ||
          typeof h.processedAt !== 'string' || typeof h.provider !== 'string' ||
          typeof h.model !== 'string') {
        console.error('history:save: missing required fields')
        return false
      }
      // Enforce size limits to prevent disk exhaustion
      const MAX_TRANSCRIPT = 10 * 1024 * 1024 // 10 MB
      const MAX_TOPSHEET = 1 * 1024 * 1024    //  1 MB
      if (h.transcript.length > MAX_TRANSCRIPT || h.topsheet.length > MAX_TOPSHEET) {
        console.error('history:save: content exceeds size limit')
        return false
      }
      await fs.mkdir(HISTORY_DIR, { recursive: true })
      // Sanitize id: only allow alphanumeric, hyphens, underscores
      const safeId = String(h.id).replace(/[^a-zA-Z0-9_-]/g, '')
      if (!safeId) throw new Error('Invalid history item id')
      const filePath = path.join(HISTORY_DIR, `${safeId}.json`)
      // Serialize only the known fields — never persist arbitrary keys
      const safeItem: HistoryItem = {
        id: safeId,
        filename: String(h.filename).slice(0, 512),
        transcript: h.transcript as string,
        topsheet: h.topsheet as string,
        processedAt: String(h.processedAt).slice(0, 64),
        provider: String(h.provider).slice(0, 64),
        model: String(h.model).slice(0, 128),
      }
      await fs.writeFile(filePath, JSON.stringify(safeItem, null, 2))
      return true
    } catch (error) {
      console.error('Error saving history:', error)
      return false
    }
  })

  ipcMain.handle('history:getAll', async () => {
    try {
      await fs.mkdir(HISTORY_DIR, { recursive: true })
      const files = await fs.readdir(HISTORY_DIR)
      const items: HistoryItem[] = []
      for (const file of files) {
        if (file.endsWith('.json')) {
          const data = await fs.readFile(path.join(HISTORY_DIR, file), 'utf-8')
          items.push(JSON.parse(data))
        }
      }
      // Sort by date, newest first
      return items.sort((a, b) => new Date(b.processedAt).getTime() - new Date(a.processedAt).getTime())
    } catch (error) {
      console.error('Error loading history:', error)
      return []
    }
  })

  ipcMain.handle('history:get', async (_event, id: unknown) => {
    try {
      if (typeof id !== 'string') return null
      const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '')
      if (!safeId) return null
      const filePath = path.join(HISTORY_DIR, `${safeId}.json`)
      const data = await fs.readFile(filePath, 'utf-8')
      return JSON.parse(data)
    } catch (error) {
      return null
    }
  })

  ipcMain.handle('history:delete', async (_event, id: unknown) => {
    try {
      if (typeof id !== 'string') return false
      const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '')
      if (!safeId) return false
      const filePath = path.join(HISTORY_DIR, `${safeId}.json`)
      await fs.unlink(filePath)
      return true
    } catch (error) {
      return false
    }
  })

  // Print functionality
  ipcMain.handle('app:print', async () => {
    const win = BrowserWindow.getFocusedWindow()
    if (win) {
      win.webContents.print({ silent: false, printBackground: true })
    }
  })
}
