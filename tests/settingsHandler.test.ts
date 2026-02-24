import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock electron IPC
const mockHandle = vi.fn()
vi.mock('electron', () => ({
  ipcMain: { handle: mockHandle },
}))

// Mock providerService
vi.mock('../electron/ipc/providers/providerService', () => ({
  getAvailableProviders: vi.fn().mockResolvedValue([
    { id: 'zai', name: 'Z.ai', available: true, models: [{ id: 'glm-4.7', name: 'GLM 4.7' }] },
  ]),
  refreshProviderModels: vi.fn().mockResolvedValue([{ id: 'glm-4.7', name: 'GLM 4.7' }]),
}))

// Mock llmService
vi.mock('../electron/ipc/providers/llmService', () => ({
  callLLM: vi.fn().mockResolvedValue({
    content: 'Connection successful!',
    inputTokens: 5,
    outputTokens: 3,
    model: 'test-model',
  }),
}))

// Mock fs/promises
const mockFs = {
  mkdir: vi.fn().mockResolvedValue(undefined),
  readFile: vi.fn().mockResolvedValue('{"providerId":"zai","modelId":"glm-4.7","temperature":0.7,"maxTokens":16000,"theme":"dark","fontSize":14,"customPromptAddition":""}'),
  writeFile: vi.fn().mockResolvedValue(undefined),
  readdir: vi.fn().mockResolvedValue([]),
  unlink: vi.fn().mockResolvedValue(undefined),
}
vi.mock('fs/promises', () => ({
  default: mockFs,
}))

const { setupSettingsHandlers } = await import('../electron/ipc/settingsHandler')

describe('settingsHandler', () => {
  let handlers: Record<string, Function> = {}

  beforeEach(() => {
    handlers = {}
    mockHandle.mockImplementation((channel: string, handler: Function) => {
      handlers[channel] = handler
    })
    vi.clearAllMocks()
    setupSettingsHandlers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers all expected IPC channels', () => {
    const expected = [
      'providers:getAll',
      'providers:refreshModels',
      'settings:getAll',
      'settings:update',
      'settings:get',
      'settings:set',
      'providers:test',
      'history:save',
      'history:getAll',
      'history:get',
      'history:delete',
      'app:print',
    ]
    for (const channel of expected) {
      expect(handlers[channel]).toBeDefined()
    }
  })

  describe('settings:update', () => {
    it('validates and saves settings', async () => {
      const result = await handlers['settings:update']({}, { providerId: 'zai', modelId: 'glm-4.7' })
      expect(mockFs.writeFile).toHaveBeenCalled()
    })

    it('rejects unknown keys silently', async () => {
      await handlers['settings:update']({}, { evilKey: 'hack', providerId: 'zai' })
      const writeCall = mockFs.writeFile.mock.calls[0]
      const written = JSON.parse(writeCall[1] as string)
      expect(written.evilKey).toBeUndefined()
      expect(written.providerId).toBe('zai')
    })

    it('rejects invalid settings values', async () => {
      await expect(
        handlers['settings:update']({}, { temperature: 999 })
      ).rejects.toThrow('Invalid value for setting: temperature')
    })

    it('rejects non-object input', async () => {
      await expect(
        handlers['settings:update']({}, 'not-an-object')
      ).rejects.toThrow('Invalid settings format')
    })

    it('rejects null input', async () => {
      await expect(
        handlers['settings:update']({}, null)
      ).rejects.toThrow('Invalid settings format')
    })

    it('rejects array input', async () => {
      await expect(
        handlers['settings:update']({}, [])
      ).rejects.toThrow('Invalid settings format')
    })
  })

  describe('settings:set', () => {
    it('validates key and value before saving', async () => {
      await handlers['settings:set']({}, 'temperature', 0.5)
      expect(mockFs.writeFile).toHaveBeenCalled()
    })

    it('rejects unknown keys', async () => {
      await expect(
        handlers['settings:set']({}, 'evilKey', 'value')
      ).rejects.toThrow('Invalid setting key')
    })

    it('rejects invalid values for known keys', async () => {
      await expect(
        handlers['settings:set']({}, 'fontSize', 999)
      ).rejects.toThrow('Invalid value for setting: fontSize')
    })

    it('rejects non-string keys', async () => {
      await expect(
        handlers['settings:set']({}, 123, 'value')
      ).rejects.toThrow('Invalid setting key')
    })
  })

  describe('settings:get', () => {
    it('returns a specific setting value', async () => {
      const result = await handlers['settings:get']({}, 'providerId')
      expect(result).toBe('zai')
    })

    it('returns undefined for unknown keys', async () => {
      const result = await handlers['settings:get']({}, 'unknownKey')
      expect(result).toBeUndefined()
    })

    it('returns undefined for non-string keys', async () => {
      const result = await handlers['settings:get']({}, 123)
      expect(result).toBeUndefined()
    })
  })

  describe('providers:test', () => {
    it('validates providerId before calling LLM', async () => {
      const result = await handlers['providers:test']({}, '!!!invalid!!!', 'model')
      expect(result.success).toBe(false)
      expect(result.error).toBe('Invalid provider ID')
    })

    it('validates modelId before calling LLM', async () => {
      const result = await handlers['providers:test']({}, 'zai', '!!!invalid!!!')
      expect(result.success).toBe(false)
      expect(result.error).toBe('Invalid model ID')
    })

    it('returns success when LLM call works', async () => {
      const result = await handlers['providers:test']({}, 'zai', 'glm-4.7')
      expect(result.success).toBe(true)
      expect(result.response).toBe('Connection successful!')
    })
  })

  describe('history:save', () => {
    it('saves a valid history item', async () => {
      const item = {
        id: 'test-123',
        filename: 'test.txt',
        transcript: 'content',
        topsheet: 'result',
        processedAt: new Date().toISOString(),
        provider: 'zai',
        model: 'glm-4.7',
      }
      const result = await handlers['history:save']({}, item)
      expect(result).toBe(true)
      expect(mockFs.writeFile).toHaveBeenCalled()
    })

    it('rejects non-object input', async () => {
      const result = await handlers['history:save']({}, 'not-an-object')
      expect(result).toBe(false)
    })

    it('rejects items missing required fields', async () => {
      const result = await handlers['history:save']({}, { id: '123' })
      expect(result).toBe(false)
    })

    it('rejects items with oversized transcript content', async () => {
      const item = {
        id: 'test-123',
        filename: 'test.txt',
        transcript: 'x'.repeat(10 * 1024 * 1024 + 1),
        topsheet: 'result',
        processedAt: new Date().toISOString(),
        provider: 'zai',
        model: 'glm-4.7',
      }
      const result = await handlers['history:save']({}, item)
      expect(result).toBe(false)
    })

    it('rejects items with oversized topsheet content', async () => {
      const item = {
        id: 'test-123',
        filename: 'test.txt',
        transcript: 'content',
        topsheet: 'x'.repeat(1024 * 1024 + 1),
        processedAt: new Date().toISOString(),
        provider: 'zai',
        model: 'glm-4.7',
      }
      const result = await handlers['history:save']({}, item)
      expect(result).toBe(false)
    })

    it('sanitizes history item id', async () => {
      const item = {
        id: '../../../etc/passwd',
        filename: 'test.txt',
        transcript: 'content',
        topsheet: 'result',
        processedAt: new Date().toISOString(),
        provider: 'zai',
        model: 'glm-4.7',
      }
      await handlers['history:save']({}, item)
      const writePath = mockFs.writeFile.mock.calls[0][0] as string
      // Path traversal stripped: no '..' or '/' in the id portion
      expect(writePath).not.toContain('..')
      // The sanitized id is "etcpasswd" (only [a-zA-Z0-9_-] chars kept)
      expect(writePath).toMatch(/etcpasswd\.json$/)
    })
  })

  describe('history:getAll', () => {
    it('returns empty array when no history', async () => {
      const result = await handlers['history:getAll']()
      expect(result).toEqual([])
    })

    it('reads and parses history files', async () => {
      mockFs.readdir.mockResolvedValue(['item1.json'])
      mockFs.readFile.mockResolvedValue(JSON.stringify({
        id: 'item1',
        filename: 'test.txt',
        transcript: 'content',
        topsheet: 'result',
        processedAt: '2026-01-01T00:00:00.000Z',
        provider: 'zai',
        model: 'glm-4.7',
      }))
      const result = await handlers['history:getAll']()
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe('item1')
    })
  })

  describe('history:delete', () => {
    it('deletes a history item by sanitized id', async () => {
      const result = await handlers['history:delete']({}, 'test-id-123')
      expect(result).toBe(true)
      expect(mockFs.unlink).toHaveBeenCalled()
      const unlinkPath = mockFs.unlink.mock.calls[0][0] as string
      expect(unlinkPath).toContain('test-id-123.json')
    })

    it('sanitizes id before deletion', async () => {
      await handlers['history:delete']({}, '../../../etc/passwd')
      const unlinkPath = mockFs.unlink.mock.calls[0][0] as string
      expect(unlinkPath).not.toContain('..')
    })
  })
})
