import { SUPPORTED_PROVIDERS } from './types'
import { resolveApiKey, resolveBaseUrl, buildAuthHeaders } from './providerService'

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface LLMRequest {
  providerId: string
  modelId: string
  prompt: string
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
}

interface LLMResponse {
  content: string
  inputTokens: number
  outputTokens: number
  model: string
}

// Universal API Provider Stack v2.0.0-lite — Test probe result
export interface TestResult {
  ok: boolean
  ms: number
  httpStatus?: number
  errorClass?: 'auth' | 'offline' | 'timeout' | 'rate' | 'server' | 'unknown'
  errorMessage?: string
  timestamp: number
}

// ── Error sanitization ────────────────────────────────────────────────────────
// Never forward raw API error bodies to renderer — may contain quota/billing info.
function sanitizeApiError(providerName: string, status: number): Error {
  const statusMap: Record<number, string> = {
    400: 'Bad request',
    401: 'Authentication failed — check your API key',
    403: 'Access denied',
    404: 'Endpoint not found — check base URL',
    429: 'Rate limit exceeded — try again later',
    500: 'Provider server error',
    503: 'Provider unavailable — try again later',
  }
  const detail = statusMap[status] ?? `HTTP ${status}`
  return new Error(`${providerName} API error: ${detail}`)
}

function classifyHttpError(status: number): TestResult['errorClass'] {
  if (status === 401 || status === 403) return 'auth'
  if (status === 429) return 'rate'
  if (status >= 500) return 'server'
  return 'unknown'
}

// ── Per-provider request body construction (LITE variant) ────────────────────
// No registry, no translation layer. Per-provider key names applied directly.
//   - OpenAI (modern): max_completion_tokens
//   - Ollama: num_predict (inside options:{})
//   - HuggingFace/TGI: max_new_tokens
//   - Anthropic: stop_sequences (array)
//   - Everything else: max_tokens
function buildChatBody(
  providerId: string,
  model: string,
  messages: ChatMessage[],
  maxTokens: number,
  temperature: number,
  stream: boolean
): Record<string, unknown> {
  // Anthropic /v1/messages shape (system as top-level field, no 'system' role in messages)
  if (providerId === 'anthropic-api' || providerId === 'claude-max') {
    const systemMsg = messages.find(m => m.role === 'system')
    const nonSystem = messages.filter(m => m.role !== 'system')
    const body: Record<string, unknown> = {
      model,
      max_tokens: maxTokens,
      temperature: Math.min(temperature, 1.0), // Anthropic caps temperature at 1.0
      messages: nonSystem.map(m => ({ role: m.role, content: m.content })),
      stream,
    }
    if (systemMsg) body.system = systemMsg.content
    return body
  }

  // Ollama native /api/chat
  if (providerId === 'ollama') {
    return {
      model,
      messages,
      stream,
      options: {
        temperature,
        num_predict: maxTokens,
      },
    }
  }

  // HuggingFace TGI — max_new_tokens
  if (providerId === 'huggingface') {
    return {
      model,
      messages,
      max_new_tokens: maxTokens,
      temperature,
      stream,
    }
  }

  // OpenAI (modern) — max_completion_tokens
  if (providerId === 'openai') {
    return {
      model,
      messages,
      max_completion_tokens: maxTokens,
      temperature,
      stream,
    }
  }

  // Every other OpenAI-compatible — max_tokens
  return {
    model,
    messages,
    max_tokens: maxTokens,
    temperature,
    stream,
  }
}

// ── Non-streaming single-shot chat (used by transcript digestion) ─────────────
export async function callLLM(request: LLMRequest): Promise<LLMResponse> {
  const { providerId, modelId, prompt, systemPrompt, maxTokens = 16000, temperature = 0.7 } = request

  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) throw new Error(`Unsupported provider: ${providerId}`)

  if (providerId === 'anthropic-api' || providerId === 'claude-max') {
    return callAnthropicLike(provider.name, providerId, modelId, prompt, systemPrompt, maxTokens, temperature)
  }

  if (providerId === 'ollama') {
    return callOllama(provider.name, modelId, prompt, systemPrompt, maxTokens, temperature)
  }

  return callOpenAICompatible(provider.name, providerId, modelId, prompt, systemPrompt, maxTokens, temperature)
}

async function callOpenAICompatible(
  providerName: string,
  providerId: string,
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)!
  const key = resolveApiKey(providerId)
  const baseUrl = resolveBaseUrl(providerId)
  if (!key) throw new Error(`${provider.envKey} not set`)
  if (!baseUrl) throw new Error(`${providerName} base URL not resolved`)

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...buildAuthHeaders(providerId, key),
  }

  const body = buildChatBody(providerId, model, messages, maxTokens, temperature, false)

  const response = await fetch(`${baseUrl}${provider.chatPath}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) throw sanitizeApiError(providerName, response.status)

  const data = await response.json() as {
    choices?: Array<{ message?: { content?: string } }>
    usage?: { prompt_tokens?: number; completion_tokens?: number }
  }
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') {
    throw new Error(`${providerName} API returned unexpected response format`)
  }
  return {
    content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    model,
  }
}

async function callAnthropicLike(
  providerName: string,
  providerId: string,
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)!
  const key = resolveApiKey(providerId)
  const baseUrl = resolveBaseUrl(providerId)
  if (!key) throw new Error(`${provider.envKey} not set (or no Anthropic (Auth) OAuth token)`)
  if (!baseUrl) throw new Error(`${providerName} base URL not resolved`)

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...buildAuthHeaders(providerId, key),
  }

  const messages: ChatMessage[] = [{ role: 'user', content: prompt }]
  if (systemPrompt) {
    // Anthropic takes system as top-level; build a message-list shape the builder expects
    messages.unshift({ role: 'system', content: systemPrompt })
  }

  const body = buildChatBody(providerId, model, messages, maxTokens, temperature, false)

  const response = await fetch(`${baseUrl}${provider.chatPath}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) throw sanitizeApiError(providerName, response.status)

  const data = await response.json() as {
    content?: Array<{ type?: string; text?: string }>
    usage?: { input_tokens?: number; output_tokens?: number }
  }
  const firstBlock = data.content?.[0]
  if (!firstBlock || firstBlock.type !== 'text' || typeof firstBlock.text !== 'string') {
    throw new Error(`${providerName} API returned unexpected response format`)
  }
  return {
    content: firstBlock.text,
    inputTokens: data.usage?.input_tokens ?? 0,
    outputTokens: data.usage?.output_tokens ?? 0,
    model,
  }
}

async function callOllama(
  providerName: string,
  model: string,
  prompt: string,
  systemPrompt?: string,
  maxTokens = 16000,
  temperature = 0.7
): Promise<LLMResponse> {
  const baseUrl = resolveBaseUrl('ollama')
  if (!baseUrl) throw new Error(`${providerName} base URL not resolved`)

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const body = buildChatBody('ollama', model, messages, maxTokens, temperature, false)

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) throw sanitizeApiError(providerName, response.status)

  const data = await response.json() as {
    message?: { content?: string }
    prompt_eval_count?: number
    eval_count?: number
  }
  const content = data.message?.content
  if (typeof content !== 'string') {
    throw new Error(`${providerName} API returned unexpected response format`)
  }
  return {
    content,
    inputTokens: data.prompt_eval_count ?? 0,
    outputTokens: data.eval_count ?? 0,
    model,
  }
}

// ── Streaming parsers (v2.0.0-lite) ──────────────────────────────────────────

/**
 * SSE parser — handles OpenAI-compatible, DeepSeek, Groq, Anthropic, etc.
 * Handles both OpenAI format (`choices[0].delta.content`) and Anthropic format
 * (`content_block_delta` event with `delta.text`).
 */
export async function* parseSSEStream(response: Response): AsyncGenerator<string> {
  if (!response.body) throw new Error('Response has no body')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') return
        if (!data) continue
        try {
          const parsed = JSON.parse(data) as {
            choices?: Array<{ delta?: { content?: string } }>
            delta?: { text?: string; type?: string }
            type?: string
          }
          // OpenAI-compatible
          const openAiContent = parsed.choices?.[0]?.delta?.content
          if (typeof openAiContent === 'string' && openAiContent.length > 0) {
            yield openAiContent
            continue
          }
          // Anthropic content_block_delta
          if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
            const text = parsed.delta.text
            if (typeof text === 'string' && text.length > 0) yield text
          }
        } catch {
          // Ignore malformed SSE frames — providers occasionally send keepalives / comments
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * NDJSON parser — Ollama native /api/chat.
 * Each line: `{"model":"...","message":{"content":"..."},"done":false}`.
 */
export async function* parseNDJSONStream(response: Response): AsyncGenerator<string> {
  if (!response.body) throw new Error('Response has no body')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const parsed = JSON.parse(line) as {
            done?: boolean
            message?: { content?: string }
            response?: string
          }
          if (parsed.done) return
          const content = parsed.message?.content ?? parsed.response
          if (typeof content === 'string' && content.length > 0) yield content
        } catch {
          // Ignore malformed NDJSON frames
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * Streaming chat completion — returns AsyncGenerator of content deltas.
 * Used by AI Modal's createChatCompletion() public API when the app wants streaming.
 */
export async function* callLLMStream(request: LLMRequest): AsyncGenerator<string> {
  const { providerId, modelId, prompt, systemPrompt, maxTokens = 16000, temperature = 0.7 } = request

  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) throw new Error(`Unsupported provider: ${providerId}`)

  const key = resolveApiKey(providerId)
  const baseUrl = resolveBaseUrl(providerId)
  if (!baseUrl) throw new Error(`${provider.name} base URL not resolved`)
  if (!key && provider.authType !== 'none') throw new Error(`${provider.envKey} not set`)

  const messages: ChatMessage[] = []
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })
  messages.push({ role: 'user', content: prompt })

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...buildAuthHeaders(providerId, key),
  }

  const body = buildChatBody(providerId, modelId, messages, maxTokens, temperature, true)

  const response = await fetch(`${baseUrl}${provider.chatPath}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) throw sanitizeApiError(provider.name, response.status)

  if (provider.streamFormat === 'ndjson') {
    yield* parseNDJSONStream(response)
  } else {
    yield* parseSSEStream(response)
  }
}

// ── Test probe (v2.0.0-lite) ─────────────────────────────────────────────────
// Minimal non-streaming chat completion with wall-clock latency + error classification.
// 15s timeout default. Returns TestResult consumed by AI Modal Tab 1.
export async function testProvider(providerId: string, modelId: string, timeoutMs = 15000): Promise<TestResult> {
  const t0 = performance.now()
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) {
    return {
      ok: false,
      ms: 0,
      errorClass: 'unknown',
      errorMessage: 'Unknown provider',
      timestamp: Date.now(),
    }
  }

  const key = resolveApiKey(providerId)
  const baseUrl = resolveBaseUrl(providerId)
  if (!baseUrl) {
    return {
      ok: false,
      ms: 0,
      errorClass: 'unknown',
      errorMessage: 'Base URL not resolved',
      timestamp: Date.now(),
    }
  }
  if (!key && provider.authType !== 'none') {
    return {
      ok: false,
      ms: 0,
      errorClass: 'auth',
      errorMessage: 'No API key',
      timestamp: Date.now(),
    }
  }

  const messages: ChatMessage[] = [{ role: 'user', content: 'ping' }]
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...buildAuthHeaders(providerId, key),
  }
  const body = buildChatBody(providerId, modelId, messages, 5, 0.7, false)

  const controller = new AbortController()
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const chatUrl = providerId === 'ollama'
      ? `${baseUrl}/api/chat`
      : `${baseUrl}${provider.chatPath}`

    const response = await fetch(chatUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    // Consume body (counts toward wall-clock)
    const text = await response.text()
    const ms = Math.round(performance.now() - t0)

    if (!response.ok) {
      return {
        ok: false,
        ms,
        httpStatus: response.status,
        errorClass: classifyHttpError(response.status),
        errorMessage: text.slice(0, 200),
        timestamp: Date.now(),
      }
    }

    return {
      ok: true,
      ms,
      httpStatus: response.status,
      timestamp: Date.now(),
    }
  } catch (err) {
    const ms = Math.round(performance.now() - t0)
    const isAbort = (err as Error).name === 'AbortError'
    return {
      ok: false,
      ms,
      errorClass: isAbort ? 'timeout' : 'offline',
      errorMessage: (err as Error).message,
      timestamp: Date.now(),
    }
  } finally {
    clearTimeout(timeoutHandle)
  }
}
