// Universal API Provider Stack — 17 providers per spec v1.2.0
// Source: /home/user/RAID/Development/Projects/apis/universal-provider-stack.md

export type AuthType = 'bearer' | 'x-api-key' | 'oauth-bearer' | 'none'
export type ProviderType = 'api-key' | 'subscription' | 'local'
export type KeySource = 'override' | 'env' | 'oauth-file' | 'none'

export interface AIProvider {
  id: string
  name: string
  envKey: string                  // env var for primary credential
  baseUrlEnvKey?: string
  endpointEnvKey?: string
  defaultBaseUrl: string
  authType: AuthType
  providerType: ProviderType
  modelsPath: string              // relative path appended to baseUrl for GET models
  chatPath: string                // relative path appended to baseUrl for POST chat
  streamFormat: 'sse' | 'ndjson'
  available: boolean
  models: AIModel[]
  // Credential resolution metadata exposed to renderer
  keySource: KeySource
  maskedKey: string               // e.g. "sk-...a8f2" or "" when none
  resolvedBaseUrl: string
}

export interface AIModel {
  id: string
  name: string
  contextWindow?: number
  maxOutput?: number
  description?: string
}

export const SUPPORTED_PROVIDERS: Omit<AIProvider, 'available' | 'models'>[] = [
  {
    id: 'anthropic-api',
    name: 'Anthropic (API)',
    envKey: 'ANTHROPIC_API_KEY',
    baseUrlEnvKey: 'ANTHROPIC_BASE_URL',
    endpointEnvKey: 'ANTHROPIC_ENDPOINT',
    defaultBaseUrl: 'https://api.anthropic.com',
    authType: 'x-api-key',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/messages',
    streamFormat: 'sse',
  },
  {
    id: 'claude-max',
    name: 'Anthropic (Auth)',
    envKey: 'CLAUDE_CODE_OAUTH_TOKEN',
    baseUrlEnvKey: 'ANTHROPIC_BASE_URL',
    defaultBaseUrl: 'https://api.anthropic.com',
    authType: 'oauth-bearer',
    providerType: 'subscription',
    modelsPath: '/v1/models',
    chatPath: '/v1/messages?beta=true',
    streamFormat: 'sse',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    envKey: 'DEEPSEEK_API_KEY',
    baseUrlEnvKey: 'DEEPSEEK_BASE_URL',
    endpointEnvKey: 'DEEPSEEK_ENDPOINT',
    defaultBaseUrl: 'https://api.deepseek.com',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/models',
    chatPath: '/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'groq',
    name: 'Groq',
    envKey: 'GROQ_API_KEY',
    baseUrlEnvKey: 'GROQ_BASE_URL',
    endpointEnvKey: 'GROQ_ENDPOINT',
    defaultBaseUrl: 'https://api.groq.com',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/openai/v1/models',
    chatPath: '/openai/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'huggingface',
    name: 'HuggingFace',
    envKey: 'HUGGINGFACE_API_KEY',
    baseUrlEnvKey: 'HUGGINGFACE_BASE_URL',
    endpointEnvKey: 'HUGGINGFACE_ENDPOINT',
    defaultBaseUrl: 'https://api-inference.huggingface.co',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/api/models?pipeline_tag=text-generation&limit=100',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'meta',
    name: 'META',
    envKey: 'META_AI_API_KEY',
    baseUrlEnvKey: 'META_AI_BASE_URL',
    endpointEnvKey: 'META_AI_ENDPOINT',
    defaultBaseUrl: 'https://api.llama.com',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/compat/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'mistral',
    name: 'Mistral',
    envKey: 'MISTRAL_API_KEY',
    baseUrlEnvKey: 'MISTRAL_BASE_URL',
    endpointEnvKey: 'MISTRAL_ENDPOINT',
    defaultBaseUrl: 'https://api.mistral.ai',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'moonshot',
    name: 'Moonshot',
    envKey: 'MOONSHOT_API_KEY',
    baseUrlEnvKey: 'MOONSHOT_BASE_URL',
    endpointEnvKey: 'MOONSHOT_ENDPOINT',
    defaultBaseUrl: 'https://api.moonshot.ai',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'nvidia',
    name: 'NVIDIA NIM',
    envKey: 'NVIDIA_API_KEY',
    baseUrlEnvKey: 'NVIDIA_BASE_URL',
    endpointEnvKey: 'NVIDIA_ENDPOINT',
    defaultBaseUrl: 'https://integrate.api.nvidia.com',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    envKey: 'OLLAMA_API_TOKEN',
    baseUrlEnvKey: 'OLLAMA_BASE_URL',
    endpointEnvKey: 'OLLAMA_ENDPOINT',
    defaultBaseUrl: 'http://localhost:11434',
    authType: 'none',
    providerType: 'local',
    modelsPath: '/api/tags',
    chatPath: '/api/chat',
    streamFormat: 'ndjson',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    envKey: 'OPENAI_API_KEY',
    baseUrlEnvKey: 'OPENAI_BASE_URL',
    endpointEnvKey: 'OPENAI_ENDPOINT',
    defaultBaseUrl: 'https://api.openai.com',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    envKey: 'OPENROUTER_API_KEY',
    baseUrlEnvKey: 'OPENROUTER_BASE_URL',
    endpointEnvKey: 'OPENROUTER_ENDPOINT',
    defaultBaseUrl: 'https://openrouter.ai/api',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    envKey: 'PERPLEXITY_API_KEY',
    baseUrlEnvKey: 'PERPLEXITY_BASE_URL',
    endpointEnvKey: 'PERPLEXITY_ENDPOINT',
    defaultBaseUrl: 'https://api.perplexity.ai',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/models',
    chatPath: '/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'pi-ai',
    name: 'Pi.ai',
    envKey: 'PI_AI_API_KEY',
    baseUrlEnvKey: 'PI_AI_BASE_URL',
    endpointEnvKey: 'PI_AI_ENDPOINT',
    defaultBaseUrl: 'https://api.inflection.ai',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'together',
    name: 'Together.AI',
    envKey: 'TOGETHER_AI_API_KEY',
    baseUrlEnvKey: 'TOGETHER_BASE_URL',
    endpointEnvKey: 'TOGETHER_ENDPOINT',
    defaultBaseUrl: 'https://api.together.xyz',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'xai',
    name: 'xAI',
    envKey: 'XAI_API_KEY',
    baseUrlEnvKey: 'XAI_BASE_URL',
    endpointEnvKey: 'XAI_ENDPOINT',
    defaultBaseUrl: 'https://api.x.ai',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/v1/models',
    chatPath: '/v1/chat/completions',
    streamFormat: 'sse',
  },
  {
    id: 'zai',
    name: 'Z.ai',
    envKey: 'ZAI_API_KEY',
    baseUrlEnvKey: 'ZAI_BASE_URL',
    endpointEnvKey: 'ZAI_ENDPOINT',
    defaultBaseUrl: 'https://api.z.ai/api/coding/paas/v4',
    authType: 'bearer',
    providerType: 'api-key',
    modelsPath: '/models',
    chatPath: '/chat/completions',
    streamFormat: 'sse',
  },
]

export const DEFAULT_PROVIDER_ID = 'zai'

// Curated fallback model lists when API fetch fails or provider has no list endpoint
export const FALLBACK_MODELS: Record<string, AIModel[]> = {
  'anthropic-api': [
    { id: 'claude-opus-4-20250514', name: 'Claude Opus 4', contextWindow: 200000, maxOutput: 32000 },
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', contextWindow: 200000, maxOutput: 64000 },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', contextWindow: 200000, maxOutput: 8192 },
    { id: 'claude-3-5-haiku-20241022', name: 'Claude 3.5 Haiku', contextWindow: 200000, maxOutput: 8192 },
  ],
  'claude-max': [
    { id: 'claude-opus-4-20250514', name: 'Claude Opus 4', contextWindow: 200000, maxOutput: 32000 },
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', contextWindow: 200000, maxOutput: 64000 },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', contextWindow: 200000, maxOutput: 8192 },
  ],
  deepseek: [
    { id: 'deepseek-chat', name: 'DeepSeek Chat', contextWindow: 64000, maxOutput: 8192 },
    { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', contextWindow: 64000, maxOutput: 8192 },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile', name: 'Llama 3.3 70B', contextWindow: 128000, maxOutput: 32768 },
    { id: 'llama-3.1-8b-instant', name: 'Llama 3.1 8B Instant', contextWindow: 128000, maxOutput: 8192 },
    { id: 'mixtral-8x7b-32768', name: 'Mixtral 8x7B', contextWindow: 32768, maxOutput: 32768 },
  ],
  huggingface: [
    { id: 'meta-llama/Llama-3.3-70B-Instruct', name: 'Llama 3.3 70B', contextWindow: 131072 },
    { id: 'mistralai/Mistral-7B-Instruct-v0.3', name: 'Mistral 7B Instruct', contextWindow: 32000 },
  ],
  meta: [
    { id: 'Llama-3.3-70B-Instruct', name: 'Llama 3.3 70B', contextWindow: 131072 },
    { id: 'Llama-4-Maverick-17B-128E-Instruct-FP8', name: 'Llama 4 Maverick 17B', contextWindow: 1000000 },
  ],
  mistral: [
    { id: 'mistral-large-latest', name: 'Mistral Large', contextWindow: 128000, maxOutput: 8192 },
    { id: 'codestral-latest', name: 'Codestral', contextWindow: 32000, maxOutput: 8192 },
  ],
  moonshot: [
    { id: 'kimi-k2-0711-preview', name: 'Kimi K2 Preview', contextWindow: 128000, maxOutput: 8192 },
    { id: 'moonshot-v1-128k', name: 'Moonshot v1 128K', contextWindow: 128000, maxOutput: 8192 },
  ],
  nvidia: [
    { id: 'meta/llama-3.3-70b-instruct', name: 'Llama 3.3 70B', contextWindow: 128000 },
    { id: 'qwen/qwen3-coder-480b-a35b-instruct', name: 'Qwen3 Coder 480B', contextWindow: 128000 },
  ],
  ollama: [
    { id: 'llama3.2', name: 'Llama 3.2 (Local)', contextWindow: 128000 },
    { id: 'qwen2.5-coder', name: 'Qwen 2.5 Coder (Local)', contextWindow: 128000 },
  ],
  openai: [
    { id: 'gpt-4o', name: 'GPT-4o', contextWindow: 128000, maxOutput: 16384 },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', contextWindow: 128000, maxOutput: 16384 },
    { id: 'o1-preview', name: 'o1 Preview', contextWindow: 128000, maxOutput: 32768 },
    { id: 'o1-mini', name: 'o1 Mini', contextWindow: 128000, maxOutput: 65536 },
  ],
  openrouter: [
    { id: 'anthropic/claude-sonnet-4', name: 'Claude Sonnet 4 (via OpenRouter)', contextWindow: 200000 },
    { id: 'openai/gpt-4o', name: 'GPT-4o (via OpenRouter)', contextWindow: 128000 },
    { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B (via OpenRouter)', contextWindow: 131072 },
  ],
  perplexity: [
    { id: 'sonar-pro', name: 'Sonar Pro', contextWindow: 200000 },
    { id: 'sonar', name: 'Sonar', contextWindow: 127000 },
    { id: 'sonar-reasoning-pro', name: 'Sonar Reasoning Pro', contextWindow: 127000 },
  ],
  'pi-ai': [
    { id: 'inflection_3_productivity', name: 'Pi 3 Productivity', contextWindow: 8000 },
    { id: 'inflection_3_pi', name: 'Pi 3', contextWindow: 8000 },
  ],
  together: [
    { id: 'meta-llama/Llama-3.3-70B-Instruct-Turbo', name: 'Llama 3.3 70B Turbo', contextWindow: 131072 },
    { id: 'deepseek-ai/DeepSeek-V3', name: 'DeepSeek V3', contextWindow: 128000 },
  ],
  xai: [
    { id: 'grok-4', name: 'Grok 4', contextWindow: 256000 },
    { id: 'grok-3', name: 'Grok 3', contextWindow: 131072 },
    { id: 'grok-3-mini', name: 'Grok 3 Mini', contextWindow: 131072 },
  ],
  zai: [
    { id: 'glm-4.7', name: 'GLM 4.7', contextWindow: 128000, maxOutput: 16000 },
    { id: 'glm-4.6', name: 'GLM 4.6', contextWindow: 128000, maxOutput: 16000 },
    { id: 'glm-4.5', name: 'GLM 4.5', contextWindow: 128000, maxOutput: 8192 },
    { id: 'glm-4.5-air', name: 'GLM 4.5 Air', contextWindow: 128000, maxOutput: 8192 },
  ],
}

// ── Claude Max OAuth token resolution (BetterClaw method) ─────────────────────
// Required headers: Authorization: Bearer {token}, anthropic-version: 2023-06-01,
// anthropic-beta: oauth-2025-04-20
// Resolution order: CLAUDE_CODE_OAUTH_TOKEN env > in-memory cache > ~/.claude/.credentials.json
export const CLAUDE_MAX_HEADERS = {
  'anthropic-version': '2023-06-01',
  'anthropic-beta': 'oauth-2025-04-20',
} as const
