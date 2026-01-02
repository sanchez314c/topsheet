import { AIProvider, AIModel, SUPPORTED_PROVIDERS, FALLBACK_MODELS } from './types'

// Raw API response shape interfaces (subset of fields we actually use)
interface RawModelEntry {
  id?: string
  name?: string
  displayName?: string
  context_window?: number
  context_length?: number
  max_context_length?: number
  inputTokenLimit?: number
  outputTokenLimit?: number
  description?: string
  supportedGenerationMethods?: string[]
  active?: boolean
}

// Fetch models from each provider's API
async function fetchZaiModels(apiKey: string, baseUrl?: string): Promise<AIModel[]> {
  try {
    const url = baseUrl ? `${baseUrl}/models` : 'https://api.z.ai/api/coding/paas/v4/models'
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    })

    if (!response.ok) throw new Error(`HTTP ${response.status}`)

    const data = await response.json() as { data?: RawModelEntry[] }
    const models = (data.data ?? [])
      .filter((m) => typeof m.id === 'string' && m.id.length > 0)
      .map((m) => ({
        id: m.id as string,
        name: (m.id as string).toUpperCase().replace(/-/g, ' ').replace('GLM ', 'GLM '),
        contextWindow: 128000,
        maxOutput: 16000,
      }))

    return models.length > 0 ? models : FALLBACK_MODELS.zai
  } catch (error) {
    console.error('Error fetching Z.ai models:', error)
    return FALLBACK_MODELS.zai
  }
}

// Anthropic does not provide a public models list endpoint — use curated fallback list
function fetchAnthropicModels(_apiKey: string): Promise<AIModel[]> {
  return Promise.resolve(FALLBACK_MODELS.anthropic)
}

async function fetchOpenAIModels(apiKey: string, baseUrl?: string): Promise<AIModel[]> {
  try {
    const url = baseUrl ? `${baseUrl}/models` : 'https://api.openai.com/v1/models'
    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    })
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const data = await response.json() as { data?: RawModelEntry[] }
    const models = (data.data ?? [])
      .filter((m) => typeof m.id === 'string' && (m.id.includes('gpt') || m.id.includes('o1')))
      .map((m) => ({
        id: m.id as string,
        name: m.id as string,
        contextWindow: m.context_window,
      }))
      .sort((a: AIModel, b: AIModel) => a.name.localeCompare(b.name))

    return models.length > 0 ? models : FALLBACK_MODELS.openai
  } catch (error) {
    console.error('Error fetching OpenAI models:', error)
    return FALLBACK_MODELS.openai
  }
}

async function fetchGoogleModels(apiKey: string): Promise<AIModel[]> {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    )
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const data = await response.json() as { models?: RawModelEntry[] }
    const models = (data.models ?? [])
      .filter((m) => typeof m.name === 'string' && m.name.includes('gemini') && m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => ({
        id: (m.name as string).replace('models/', ''),
        name: m.displayName ?? (m.name as string).replace('models/', ''),
        contextWindow: m.inputTokenLimit,
        maxOutput: m.outputTokenLimit,
        description: m.description,
      }))

    return models.length > 0 ? models : FALLBACK_MODELS.google
  } catch (error) {
    console.error('Error fetching Google models:', error)
    return FALLBACK_MODELS.google
  }
}

async function fetchGroqModels(apiKey: string): Promise<AIModel[]> {
  try {
    const response = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    })
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const data = await response.json() as { data?: RawModelEntry[] }
    const models = (data.data ?? [])
      .filter((m) => typeof m.id === 'string' && m.active !== false)
      .map((m) => ({
        id: m.id as string,
        name: m.id as string,
        contextWindow: m.context_window,
      }))

    return models.length > 0 ? models : FALLBACK_MODELS.groq
  } catch (error) {
    console.error('Error fetching Groq models:', error)
    return FALLBACK_MODELS.groq
  }
}

async function fetchMistralModels(apiKey: string): Promise<AIModel[]> {
  try {
    const response = await fetch('https://api.mistral.ai/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    })
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const data = await response.json() as { data?: RawModelEntry[] }
    const models = (data.data ?? [])
      .filter((m) => typeof m.id === 'string')
      .map((m) => ({
        id: m.id as string,
        name: m.id as string,
        contextWindow: m.max_context_length,
      }))

    return models.length > 0 ? models : FALLBACK_MODELS.mistral
  } catch (error) {
    console.error('Error fetching Mistral models:', error)
    return FALLBACK_MODELS.mistral
  }
}

async function fetchXAIModels(apiKey: string): Promise<AIModel[]> {
  try {
    const response = await fetch('https://api.x.ai/v1/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    })
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const data = await response.json() as { data?: RawModelEntry[] }
    const models = (data.data ?? [])
      .filter((m) => typeof m.id === 'string')
      .map((m) => ({
        id: m.id as string,
        name: m.id as string,
        contextWindow: m.context_length,
      }))

    return models.length > 0 ? models : FALLBACK_MODELS.xai
  } catch (error) {
    console.error('Error fetching xAI models:', error)
    return FALLBACK_MODELS.xai
  }
}

async function fetchDeepSeekModels(apiKey: string): Promise<AIModel[]> {
  try {
    const response = await fetch('https://api.deepseek.com/models', {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    })
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    
    const data = await response.json() as { data?: RawModelEntry[] }
    const models = (data.data ?? [])
      .filter((m) => typeof m.id === 'string')
      .map((m) => ({
        id: m.id as string,
        name: m.id as string,
      }))

    return models.length > 0 ? models : FALLBACK_MODELS.deepseek
  } catch (error) {
    console.error('Error fetching DeepSeek models:', error)
    return FALLBACK_MODELS.deepseek
  }
}

export async function getAvailableProviders(): Promise<AIProvider[]> {
  const providers: AIProvider[] = []
  
  for (const provider of SUPPORTED_PROVIDERS) {
    const apiKey = process.env[provider.envKey]
    const baseUrl = provider.baseUrlEnvKey ? process.env[provider.baseUrlEnvKey] : undefined
    const available = !!apiKey
    
    let models: AIModel[] = []
    
    if (available) {
      switch (provider.id) {
        case 'zai':
          models = await fetchZaiModels(apiKey!, baseUrl)
          break
        case 'anthropic':
          models = await fetchAnthropicModels(apiKey!)
          break
        case 'openai':
          models = await fetchOpenAIModels(apiKey!, baseUrl)
          break
        case 'google':
          models = await fetchGoogleModels(apiKey!)
          break
        case 'groq':
          models = await fetchGroqModels(apiKey!)
          break
        case 'mistral':
          models = await fetchMistralModels(apiKey!)
          break
        case 'xai':
          models = await fetchXAIModels(apiKey!)
          break
        case 'deepseek':
          models = await fetchDeepSeekModels(apiKey!)
          break
        default:
          models = FALLBACK_MODELS[provider.id] || []
      }
    }
    
    providers.push({
      ...provider,
      available,
      models,
    })
  }
  
  return providers
}

export async function refreshProviderModels(providerId: unknown): Promise<AIModel[]> {
  if (typeof providerId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(providerId)) return []
  const provider = SUPPORTED_PROVIDERS.find(p => p.id === providerId)
  if (!provider) return []
  
  const apiKey = process.env[provider.envKey]
  if (!apiKey) return []
  
  const baseUrl = provider.baseUrlEnvKey ? process.env[provider.baseUrlEnvKey] : undefined
  
  switch (providerId) {
    case 'zai':
      return fetchZaiModels(apiKey, baseUrl)
    case 'anthropic':
      return fetchAnthropicModels(apiKey)
    case 'openai':
      return fetchOpenAIModels(apiKey, baseUrl)
    case 'google':
      return fetchGoogleModels(apiKey)
    case 'groq':
      return fetchGroqModels(apiKey)
    case 'mistral':
      return fetchMistralModels(apiKey)
    case 'xai':
      return fetchXAIModels(apiKey)
    case 'deepseek':
      return fetchDeepSeekModels(apiKey)
    default:
      return FALLBACK_MODELS[providerId] || []
  }
}
