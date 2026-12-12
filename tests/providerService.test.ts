import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const originalEnv = process.env

// Universal Provider Stack — 17 providers alphabetical
const EXPECTED_IDS = [
  'anthropic-api',
  'claude-max',
  'deepseek',
  'groq',
  'huggingface',
  'meta',
  'mistral',
  'moonshot',
  'nvidia',
  'ollama',
  'openai',
  'openrouter',
  'perplexity',
  'pi-ai',
  'together',
  'xai',
  'zai',
]

const ALL_ENV_KEYS = [
  'ANTHROPIC_API_KEY',
  'CLAUDE_CODE_OAUTH_TOKEN',
  'DEEPSEEK_API_KEY',
  'GROQ_API_KEY',
  'HUGGINGFACE_API_KEY',
  'META_AI_API_KEY',
  'MISTRAL_API_KEY',
  'MOONSHOT_API_KEY',
  'NVIDIA_API_KEY',
  'OLLAMA_API_TOKEN',
  'OPENAI_API_KEY',
  'OPENROUTER_API_KEY',
  'PERPLEXITY_API_KEY',
  'PI_AI_API_KEY',
  'TOGETHER_AI_API_KEY',
  'XAI_API_KEY',
  'ZAI_API_KEY',
]

describe('providerService', () => {
  beforeEach(() => {
    process.env = { ...originalEnv }
    for (const k of ALL_ENV_KEYS) delete process.env[k]
    vi.resetModules()
  })

  afterEach(() => {
    process.env = originalEnv
    vi.restoreAllMocks()
  })

  describe('getAvailableProviders', () => {
    it('returns 17 providers; Ollama is always available (local, no key required)', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ models: [] }),
      } as unknown as Response)

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      expect(providers).toHaveLength(17)
      const ollama = providers.find(p => p.id === 'ollama')
      expect(ollama?.available).toBe(true)

      // Non-local providers without env keys should be unavailable,
      // EXCEPT claude-max which may auto-detect from ~/.claude/.credentials.json.
      for (const p of providers) {
        if (p.id === 'ollama' || p.id === 'claude-max') continue
        expect(p.available).toBe(false)
        expect(p.models).toEqual([])
      }
    })

    it('marks provider as available when API key env var is present', async () => {
      process.env.ZAI_API_KEY = 'test-key'

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const zai = providers.find(p => p.id === 'zai')
      expect(zai?.available).toBe(true)
      expect(zai?.models.length).toBeGreaterThan(0)
    })

    it('uses fallback models when API fetch fails', async () => {
      process.env.ZAI_API_KEY = 'bad-key'
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'))

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const zai = providers.find(p => p.id === 'zai')
      expect(zai?.available).toBe(true)
      expect(zai?.models.length).toBeGreaterThan(0)
    })

    it('fetches and processes OpenAI models from /v1/models', async () => {
      process.env.OPENAI_API_KEY = 'test-key'
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          data: [
            { id: 'gpt-4o' },
            { id: 'gpt-4o-mini' },
            { id: 'dall-e-3' },
          ],
        }),
      } as unknown as Response)

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const openai = providers.find(p => p.id === 'openai')
      expect(openai?.available).toBe(true)
      expect(openai?.models.length).toBe(3)
      // Sorted alphabetically
      expect(openai?.models.map(m => m.id)).toEqual(['dall-e-3', 'gpt-4o', 'gpt-4o-mini'])
    })
  })

  describe('refreshProviderModels', () => {
    it('returns empty for invalid providerId', async () => {
      const { refreshProviderModels } = await import('../electron/ipc/providers/providerService')
      const result = await refreshProviderModels('!!!invalid!!!')
      expect(result).toEqual([])
    })

    it('returns empty for non-string providerId', async () => {
      const { refreshProviderModels } = await import('../electron/ipc/providers/providerService')
      const result = await refreshProviderModels(123 as unknown as string)
      expect(result).toEqual([])
    })

    it('returns empty for unknown provider', async () => {
      const { refreshProviderModels } = await import('../electron/ipc/providers/providerService')
      const result = await refreshProviderModels('unknown-provider')
      expect(result).toEqual([])
    })

    it('returns empty when no API key set for non-local provider', async () => {
      const { refreshProviderModels } = await import('../electron/ipc/providers/providerService')
      const result = await refreshProviderModels('zai')
      expect(result).toEqual([])
    })
  })

  describe('SUPPORTED_PROVIDERS', () => {
    it('exports all 17 expected providers in alphabetical order', async () => {
      const { SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      expect(SUPPORTED_PROVIDERS).toHaveLength(17)
      const ids = SUPPORTED_PROVIDERS.map(p => p.id)
      expect(ids).toEqual(EXPECTED_IDS)
    })

    it('each provider has required Universal Stack fields', async () => {
      const { SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      for (const provider of SUPPORTED_PROVIDERS) {
        expect(provider.id).toBeTruthy()
        expect(provider.name).toBeTruthy()
        expect(provider.envKey).toBeTruthy()
        expect(provider.defaultBaseUrl).toMatch(/^https?:\/\//)
        expect(provider.modelsPath).toMatch(/^\//)
        expect(provider.chatPath).toMatch(/^\//)
        expect(['bearer', 'x-api-key', 'oauth-bearer', 'none']).toContain(provider.authType)
        expect(['api-key', 'subscription', 'local']).toContain(provider.providerType)
      }
    })

    it('Claude Max is subscription type with oauth-bearer auth', async () => {
      const { SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      const cm = SUPPORTED_PROVIDERS.find(p => p.id === 'claude-max')
      expect(cm?.providerType).toBe('subscription')
      expect(cm?.authType).toBe('oauth-bearer')
      expect(cm?.chatPath).toContain('?beta=true')
    })

    it('Ollama is local type with none auth and ndjson stream format', async () => {
      const { SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      const ol = SUPPORTED_PROVIDERS.find(p => p.id === 'ollama')
      expect(ol?.providerType).toBe('local')
      expect(ol?.authType).toBe('none')
      expect(ol?.streamFormat).toBe('ndjson')
    })
  })

  describe('FALLBACK_MODELS', () => {
    it('has fallback models for all 17 providers', async () => {
      const { FALLBACK_MODELS, SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      for (const provider of SUPPORTED_PROVIDERS) {
        expect(FALLBACK_MODELS[provider.id]).toBeDefined()
        expect(FALLBACK_MODELS[provider.id].length).toBeGreaterThan(0)
      }
    })

    it('each fallback model has id and name', async () => {
      const { FALLBACK_MODELS } = await import('../electron/ipc/providers/types')
      for (const [, models] of Object.entries(FALLBACK_MODELS)) {
        for (const model of models) {
          expect(model.id).toBeTruthy()
          expect(model.name).toBeTruthy()
        }
      }
    })
  })

  describe('resolveApiKey', () => {
    it('returns env var when no override present', async () => {
      process.env.ZAI_API_KEY = 'from-env'
      const { resolveApiKey } = await import('../electron/ipc/providers/providerService')
      expect(resolveApiKey('zai')).toBe('from-env')
    })

    it('returns null for non-local provider without key or env', async () => {
      const { resolveApiKey } = await import('../electron/ipc/providers/providerService')
      expect(resolveApiKey('openai')).toBeNull()
    })

    it('returns sentinel "local" for Ollama without any key', async () => {
      const { resolveApiKey } = await import('../electron/ipc/providers/providerService')
      expect(resolveApiKey('ollama')).toBe('local')
    })
  })
})
