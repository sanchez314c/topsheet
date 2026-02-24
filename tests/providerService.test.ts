import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const originalEnv = process.env

describe('providerService', () => {
  beforeEach(() => {
    process.env = { ...originalEnv }
    vi.resetModules()
  })

  afterEach(() => {
    process.env = originalEnv
    vi.restoreAllMocks()
  })

  describe('getAvailableProviders', () => {
    it('returns providers with available=false when no API keys set', async () => {
      // Clear all API keys
      delete process.env.ZAI_API_KEY
      delete process.env.ANTHROPIC_API_KEY
      delete process.env.OPENAI_API_KEY
      delete process.env.GEMINI_API_KEY
      delete process.env.GROQ_API_KEY
      delete process.env.MISTRAL_API_KEY
      delete process.env.XAI_API_KEY
      delete process.env.DEEPSEEK_API_KEY

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      expect(providers).toHaveLength(8)
      for (const p of providers) {
        expect(p.available).toBe(false)
        expect(p.models).toEqual([])
      }
    })

    it('marks provider as available when API key is present', async () => {
      process.env.ZAI_API_KEY = 'test-key'
      delete process.env.ANTHROPIC_API_KEY
      delete process.env.OPENAI_API_KEY
      delete process.env.GEMINI_API_KEY
      delete process.env.GROQ_API_KEY
      delete process.env.MISTRAL_API_KEY
      delete process.env.XAI_API_KEY
      delete process.env.DEEPSEEK_API_KEY

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const zaiProvider = providers.find(p => p.id === 'zai')
      expect(zaiProvider?.available).toBe(true)
      expect(zaiProvider?.models.length).toBeGreaterThan(0)
    })

    it('uses fallback models when API fetch fails', async () => {
      process.env.ZAI_API_KEY = 'bad-key'
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network error'))

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const zaiProvider = providers.find(p => p.id === 'zai')
      expect(zaiProvider?.available).toBe(true)
      // Should fall back to hardcoded models
      expect(zaiProvider?.models.length).toBeGreaterThan(0)
    })

    it('fetches and processes OpenAI models', async () => {
      process.env.OPENAI_API_KEY = 'test-key'
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          data: [
            { id: 'gpt-4o', name: 'GPT-4o' },
            { id: 'gpt-4o-mini', name: 'GPT-4o Mini' },
            { id: 'dall-e-3', name: 'DALL-E 3' },  // Should be filtered out
          ],
        }),
      } as any)

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const openaiProvider = providers.find(p => p.id === 'openai')
      expect(openaiProvider?.available).toBe(true)
      expect(openaiProvider?.models.length).toBe(2)
      expect(openaiProvider?.models.every(m => m.id.includes('gpt'))).toBe(true)
    })

    it('fetches Google models with correct filtering', async () => {
      process.env.GEMINI_API_KEY = 'test-key'
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          models: [
            { name: 'models/gemini-2.0-flash', displayName: 'Gemini 2.0 Flash', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-1.5-pro', displayName: 'Gemini 1.5 Pro', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/text-bison', displayName: 'Text Bison', supportedGenerationMethods: ['generateContent'] },  // Not gemini
            { name: 'models/gemini-embedding', displayName: 'Embedding', supportedGenerationMethods: ['embedContent'] },  // No generateContent
          ],
        }),
      } as any)

      const { getAvailableProviders } = await import('../electron/ipc/providers/providerService')
      const providers = await getAvailableProviders()

      const googleProvider = providers.find(p => p.id === 'google')
      expect(googleProvider?.models.length).toBe(2)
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
      const result = await refreshProviderModels(123 as any)
      expect(result).toEqual([])
    })

    it('returns empty for unknown provider', async () => {
      const { refreshProviderModels } = await import('../electron/ipc/providers/providerService')
      const result = await refreshProviderModels('unknown-provider')
      expect(result).toEqual([])
    })

    it('returns empty when no API key set', async () => {
      delete process.env.ZAI_API_KEY
      const { refreshProviderModels } = await import('../electron/ipc/providers/providerService')
      const result = await refreshProviderModels('zai')
      expect(result).toEqual([])
    })
  })

  describe('SUPPORTED_PROVIDERS', () => {
    it('exports all 8 expected providers', async () => {
      const { SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      expect(SUPPORTED_PROVIDERS).toHaveLength(8)
      const ids = SUPPORTED_PROVIDERS.map(p => p.id).sort()
      expect(ids).toEqual(['anthropic', 'deepseek', 'google', 'groq', 'mistral', 'openai', 'xai', 'zai'])
    })

    it('each provider has required fields', async () => {
      const { SUPPORTED_PROVIDERS } = await import('../electron/ipc/providers/types')
      for (const provider of SUPPORTED_PROVIDERS) {
        expect(provider.id).toBeTruthy()
        expect(provider.name).toBeTruthy()
        expect(provider.envKey).toBeTruthy()
        expect(typeof provider.id).toBe('string')
        expect(typeof provider.name).toBe('string')
        expect(typeof provider.envKey).toBe('string')
      }
    })
  })

  describe('FALLBACK_MODELS', () => {
    it('has fallback models for all providers', async () => {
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
})
