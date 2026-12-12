import { describe, it, expect, vi, beforeEach } from 'vitest'

const { callLLM } = await import('../electron/ipc/providers/llmService')

describe('llmService', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    // Set up API keys for testing — one per provider touched by the tests
    process.env.ZAI_API_KEY = 'test-zai-key'
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key'
    process.env.OPENAI_API_KEY = 'test-openai-key'
    process.env.GROQ_API_KEY = 'test-groq-key'
    process.env.MISTRAL_API_KEY = 'test-mistral-key'
    process.env.XAI_API_KEY = 'test-xai-key'
    process.env.DEEPSEEK_API_KEY = 'test-deepseek-key'
  })

  describe('callLLM', () => {
    it('throws for unsupported provider', async () => {
      await expect(callLLM({
        providerId: 'unsupported',
        modelId: 'test-model',
        prompt: 'test',
      })).rejects.toThrow('Unsupported provider: unsupported')
    })

    it('throws when API key is missing', async () => {
      delete process.env.ZAI_API_KEY
      await expect(callLLM({
        providerId: 'zai',
        modelId: 'test-model',
        prompt: 'test',
      })).rejects.toThrow('ZAI_API_KEY not set')
    })

    it('throws when Anthropic (API) key is missing', async () => {
      delete process.env.ANTHROPIC_API_KEY
      await expect(callLLM({
        providerId: 'anthropic-api',
        modelId: 'claude-sonnet-4-20250514',
        prompt: 'test',
      })).rejects.toThrow('ANTHROPIC_API_KEY not set')
    })

    it('calls Anthropic (API) /v1/messages with x-api-key header', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          content: [{ type: 'text', text: 'Mock response from Anthropic' }],
          usage: { input_tokens: 10, output_tokens: 5 },
        }),
      } as unknown as Response)

      const result = await callLLM({
        providerId: 'anthropic-api',
        modelId: 'claude-sonnet-4-20250514',
        prompt: 'Hello',
        maxTokens: 100,
        temperature: 0.5,
      })

      expect(result.content).toBe('Mock response from Anthropic')
      expect(result.inputTokens).toBe(10)
      expect(result.outputTokens).toBe(5)
      const call = fetchSpy.mock.calls[0]
      expect(call[0]).toContain('/v1/messages')
      const headers = (call[1] as RequestInit).headers as Record<string, string>
      expect(headers['x-api-key']).toBe('test-anthropic-key')
      expect(headers['anthropic-version']).toBe('2023-06-01')

      fetchSpy.mockRestore()
    })

    it('calls Claude Max with Authorization Bearer + anthropic-beta + ?beta=true', async () => {
      process.env.CLAUDE_CODE_OAUTH_TOKEN = 'oauth-test-token'

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          content: [{ type: 'text', text: 'Claude Max response' }],
          usage: { input_tokens: 7, output_tokens: 3 },
        }),
      } as unknown as Response)

      const result = await callLLM({
        providerId: 'claude-max',
        modelId: 'claude-opus-4-20250514',
        prompt: 'Hello',
      })

      expect(result.content).toBe('Claude Max response')
      const call = fetchSpy.mock.calls[0]
      expect(call[0]).toContain('/v1/messages?beta=true')
      const headers = (call[1] as RequestInit).headers as Record<string, string>
      expect(headers.Authorization).toBe('Bearer oauth-test-token')
      expect(headers['anthropic-beta']).toBe('oauth-2025-04-20')
      expect(headers['anthropic-version']).toBe('2023-06-01')

      fetchSpy.mockRestore()
    })

    it('handles fetch-based providers (zai) with success response', async () => {
      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({
          choices: [{ message: { content: 'Z.ai response' } }],
          usage: { prompt_tokens: 20, completion_tokens: 10 },
        }),
      }
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as unknown as Response)

      const result = await callLLM({
        providerId: 'zai',
        modelId: 'glm-4.7',
        prompt: 'Test prompt',
      })

      expect(result.content).toBe('Z.ai response')
      expect(result.inputTokens).toBe(20)
      expect(result.outputTokens).toBe(10)
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/chat/completions'),
        expect.objectContaining({ method: 'POST' })
      )

      fetchSpy.mockRestore()
    })

    it('handles fetch errors with sanitized messages', async () => {
      const mockResponse = { ok: false, status: 429 }
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as unknown as Response)

      await expect(callLLM({
        providerId: 'zai',
        modelId: 'glm-4.7',
        prompt: 'test',
      })).rejects.toThrow('Z.ai API error: Rate limit exceeded')

      vi.restoreAllMocks()
    })

    it('handles 401 auth errors', async () => {
      const mockResponse = { ok: false, status: 401 }
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as unknown as Response)

      await expect(callLLM({
        providerId: 'openai',
        modelId: 'gpt-4o',
        prompt: 'test',
      })).rejects.toThrow('OpenAI API error: Authentication failed')

      vi.restoreAllMocks()
    })

    it('handles unexpected response format from fetch providers', async () => {
      const mockResponse = {
        ok: true,
        json: () => Promise.resolve({ choices: [{ message: {} }] }),
      }
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(mockResponse as unknown as Response)

      await expect(callLLM({
        providerId: 'zai',
        modelId: 'glm-4.7',
        prompt: 'test',
      })).rejects.toThrow('Z.ai API returned unexpected response format')

      vi.restoreAllMocks()
    })

    it('includes system prompt in messages when provided', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          choices: [{ message: { content: 'ok' } }],
          usage: { prompt_tokens: 0, completion_tokens: 0 },
        }),
      } as unknown as Response)

      await callLLM({
        providerId: 'openai',
        modelId: 'gpt-4o',
        prompt: 'user prompt',
        systemPrompt: 'system instructions',
      })

      const callBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
      expect(callBody.messages).toEqual([
        { role: 'system', content: 'system instructions' },
        { role: 'user', content: 'user prompt' },
      ])

      fetchSpy.mockRestore()
    })

    it('handles Ollama provider via /api/chat with NDJSON-compatible body', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          message: { role: 'assistant', content: 'Ollama response' },
          prompt_eval_count: 15,
          eval_count: 8,
        }),
      } as unknown as Response)

      const result = await callLLM({
        providerId: 'ollama',
        modelId: 'llama3.2',
        prompt: 'test',
      })

      expect(result.content).toBe('Ollama response')
      expect(result.inputTokens).toBe(15)
      expect(result.outputTokens).toBe(8)
      const call = fetchSpy.mock.calls[0]
      expect(call[0]).toContain('/api/chat')
      const body = JSON.parse((call[1] as RequestInit).body as string)
      expect(body.stream).toBe(false)

      fetchSpy.mockRestore()
    })

    it('handles all OpenAI-compatible fetch-based providers', async () => {
      const providers = ['groq', 'mistral', 'xai', 'deepseek'] as const
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          choices: [{ message: { content: 'response' } }],
          usage: { prompt_tokens: 1, completion_tokens: 1 },
        }),
      } as unknown as Response)

      for (const provider of providers) {
        const result = await callLLM({
          providerId: provider,
          modelId: 'test-model',
          prompt: 'test',
        })
        expect(result.content).toBe('response')
      }

      expect(fetchSpy).toHaveBeenCalledTimes(providers.length)
      fetchSpy.mockRestore()
    })
  })
})
