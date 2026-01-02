export interface AIProvider {
  id: string
  name: string
  envKey: string
  baseUrlEnvKey?: string
  available: boolean
  models: AIModel[]
}

export interface AIModel {
  id: string
  name: string
  contextWindow?: number
  maxOutput?: number
  description?: string
}

export interface ProviderConfig {
  providerId: string
  modelId: string
}

export const SUPPORTED_PROVIDERS: Omit<AIProvider, 'available' | 'models'>[] = [
  {
    id: 'zai',
    name: 'Z.ai (GLM)',
    envKey: 'ZAI_API_KEY',
    baseUrlEnvKey: 'ZAI_BASE_URL',
  },
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    envKey: 'ANTHROPIC_API_KEY',
    baseUrlEnvKey: 'ANTHROPIC_BASE_URL',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    envKey: 'OPENAI_API_KEY',
    baseUrlEnvKey: 'OPENAI_BASE_URL',
  },
  {
    id: 'google',
    name: 'Google (Gemini)',
    envKey: 'GEMINI_API_KEY',
    baseUrlEnvKey: 'GEMINI_BASE_URL',
  },
  {
    id: 'groq',
    name: 'Groq',
    envKey: 'GROQ_API_KEY',
    baseUrlEnvKey: 'GROQ_BASE_URL',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    envKey: 'MISTRAL_API_KEY',
    baseUrlEnvKey: 'MISTRAL_BASE_URL',
  },
  {
    id: 'xai',
    name: 'xAI (Grok)',
    envKey: 'XAI_API_KEY',
    baseUrlEnvKey: 'XAI_BASE_URL',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    envKey: 'DEEPSEEK_API_KEY',
    baseUrlEnvKey: 'DEEPSEEK_BASE_URL',
  },
]

// Fallback models if API fetch fails
export const FALLBACK_MODELS: Record<string, AIModel[]> = {
  zai: [
    { id: 'glm-4.7', name: 'GLM 4.7', contextWindow: 128000, maxOutput: 16000 },
    { id: 'glm-4.6', name: 'GLM 4.6', contextWindow: 128000, maxOutput: 16000 },
    { id: 'glm-4.5', name: 'GLM 4.5', contextWindow: 128000, maxOutput: 8192 },
    { id: 'glm-4.5-air', name: 'GLM 4.5 Air', contextWindow: 128000, maxOutput: 8192 },
  ],
  anthropic: [
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', contextWindow: 200000, maxOutput: 64000 },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', contextWindow: 200000, maxOutput: 8192 },
    { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', contextWindow: 200000, maxOutput: 8192 },
    { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', contextWindow: 200000, maxOutput: 4096 },
  ],
  openai: [
    { id: 'gpt-4o', name: 'GPT-4o', contextWindow: 128000, maxOutput: 16384 },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', contextWindow: 128000, maxOutput: 16384 },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', contextWindow: 128000, maxOutput: 4096 },
    { id: 'o1-preview', name: 'o1 Preview', contextWindow: 128000, maxOutput: 32768 },
    { id: 'o1-mini', name: 'o1 Mini', contextWindow: 128000, maxOutput: 65536 },
  ],
  google: [
    { id: 'gemini-2.0-flash-exp', name: 'Gemini 2.0 Flash', contextWindow: 1000000, maxOutput: 8192 },
    { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', contextWindow: 2000000, maxOutput: 8192 },
    { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', contextWindow: 1000000, maxOutput: 8192 },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', contextWindow: 128000, maxOutput: 32768 },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', contextWindow: 128000, maxOutput: 8192 },
    { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', contextWindow: 32768, maxOutput: 32768 },
  ],
  mistral: [
    { id: 'mistral-large-latest', name: 'Mistral Large', contextWindow: 128000, maxOutput: 8192 },
    { id: 'mistral-medium-latest', name: 'Mistral Medium', contextWindow: 32000, maxOutput: 8192 },
    { id: 'mistral-small-latest', name: 'Mistral Small', contextWindow: 32000, maxOutput: 8192 },
    { id: 'codestral-latest', name: 'Codestral', contextWindow: 32000, maxOutput: 8192 },
  ],
  xai: [
    { id: 'grok-beta', name: 'Grok Beta', contextWindow: 131072, maxOutput: 4096 },
    { id: 'grok-2-1212', name: 'Grok 2', contextWindow: 131072, maxOutput: 4096 },
  ],
  deepseek: [
    { id: 'deepseek-chat', name: 'DeepSeek Chat', contextWindow: 64000, maxOutput: 8192 },
    { id: 'deepseek-coder', name: 'DeepSeek Coder', contextWindow: 64000, maxOutput: 8192 },
    { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', contextWindow: 64000, maxOutput: 8192 },
  ],
}
