import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock electron IPC
const mockHandle = vi.fn()
vi.mock('electron', () => ({
  ipcMain: { handle: mockHandle },
}))

// Mock llmService
const mockCallLLM = vi.fn().mockResolvedValue({
  content: '## Summary\nTest analysis results\n## Topics\n- Topic 1',
  inputTokens: 100,
  outputTokens: 50,
  model: 'glm-4.7',
})
vi.mock('../electron/ipc/providers/llmService', () => ({
  callLLM: mockCallLLM,
}))

// Mock fs/promises
const mockFs = {
  readFile: vi.fn().mockResolvedValue('{"providerId":"zai","modelId":"glm-4.7","temperature":0.7,"maxTokens":16000,"customPromptAddition":""}'),
}
vi.mock('fs/promises', () => ({
  default: mockFs,
}))

const { setupClaudeHandlers } = await import('../electron/ipc/claudeHandler')

describe('claudeHandler', () => {
  let handlers: Record<string, Function> = {}

  beforeEach(() => {
    handlers = {}
    mockHandle.mockImplementation((channel: string, handler: Function) => {
      handlers[channel] = handler
    })
    vi.clearAllMocks()
    // Default: return settings
    mockFs.readFile.mockResolvedValue('{"providerId":"zai","modelId":"glm-4.7","temperature":0.7,"maxTokens":16000,"customPromptAddition":""}')
    setupClaudeHandlers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers transcript:process and llm:test channels', () => {
    expect(handlers['transcript:process']).toBeDefined()
    expect(handlers['llm:test']).toBeDefined()
  })

  describe('transcript:process', () => {
    it('processes a valid transcript', async () => {
      const result = await handlers['transcript:process']({}, 'Hello world', 'test.txt')

      expect(result.filename).toBe('test.txt')
      expect(result.topsheet).toContain('Test analysis results')
      expect(result.provider).toBe('zai')
      expect(result.tokens.input).toBe(100)
      expect(result.tokens.output).toBe(50)
    })

    it('rejects non-string content', async () => {
      await expect(
        handlers['transcript:process']({}, 123, 'test.txt')
      ).rejects.toThrow('Invalid transcript input')
    })

    it('rejects non-string filename', async () => {
      await expect(
        handlers['transcript:process']({}, 'content', 123)
      ).rejects.toThrow('Invalid transcript input')
    })

    it('rejects empty content', async () => {
      await expect(
        handlers['transcript:process']({}, '', 'test.txt')
      ).rejects.toThrow('Transcript is empty')
    })

    it('rejects oversized content (over 10MB)', async () => {
      const bigContent = 'x'.repeat(10 * 1024 * 1024 + 1)
      await expect(
        handlers['transcript:process']({}, bigContent, 'test.txt')
      ).rejects.toThrow('Transcript is too large to process')
    })

    it('includes custom prompt addition when set', async () => {
      mockFs.readFile.mockResolvedValue('{"providerId":"zai","modelId":"glm-4.7","temperature":0.7,"maxTokens":16000,"customPromptAddition":"Custom instructions here"}')

      await handlers['transcript:process']({}, 'content', 'test.txt')

      const callArgs = mockCallLLM.mock.calls[0][0]
      expect(callArgs.prompt).toContain('---CUSTOM INSTRUCTIONS---')
      expect(callArgs.prompt).toContain('Custom instructions here')
    })

    it('passes correct settings to callLLM', async () => {
      await handlers['transcript:process']({}, 'content', 'test.txt')

      expect(mockCallLLM).toHaveBeenCalledWith({
        providerId: 'zai',
        modelId: 'glm-4.7',
        prompt: expect.any(String),
        maxTokens: 16000,
        temperature: 0.7,
      })
    })
  })

  describe('llm:test', () => {
    it('returns success when LLM responds', async () => {
      const result = await handlers['llm:test']()
      expect(result.success).toBe(true)
      expect(result.provider).toBe('zai')
      expect(result.model).toBe('glm-4.7')
    })

    it('returns error when LLM fails', async () => {
      mockCallLLM.mockRejectedValue(new Error('API key not set'))
      const result = await handlers['llm:test']()
      expect(result.success).toBe(false)
      expect(result.error).toBe('API key not set')
    })
  })
})
