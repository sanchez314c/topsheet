import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock electron IPC and dialog
const mockHandle = vi.fn()
const mockShowOpenDialog = vi.fn().mockResolvedValue({ canceled: true, filePaths: [] })
const mockShowSaveDialog = vi.fn().mockResolvedValue({ canceled: true, filePath: null })

vi.mock('electron', () => ({
  ipcMain: { handle: mockHandle },
  dialog: {
    showOpenDialog: mockShowOpenDialog,
    showSaveDialog: mockShowSaveDialog,
  },
  BrowserWindow: vi.fn().mockImplementation(() => ({
    loadURL: vi.fn().mockResolvedValue(undefined),
    webContents: {
      printToPDF: vi.fn().mockResolvedValue(Buffer.from('pdf-content')),
    },
    isDestroyed: vi.fn().mockReturnValue(false),
    destroy: vi.fn(),
  })),
}))

// Mock fs/promises
const mockFs = {
  readFile: vi.fn().mockResolvedValue('file content'),
  writeFile: vi.fn().mockResolvedValue(undefined),
}
vi.mock('fs/promises', () => ({
  default: mockFs,
}))

const { setupFileHandlers } = await import('../electron/ipc/fileHandler')

describe('fileHandler', () => {
  let handlers: Record<string, Function> = {}

  beforeEach(() => {
    handlers = {}
    mockHandle.mockImplementation((channel: string, handler: Function) => {
      handlers[channel] = handler
    })
    vi.clearAllMocks()
    setupFileHandlers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers all file IPC channels', () => {
    const expected = ['file:select', 'file:read', 'file:save', 'file:exportPdf']
    for (const channel of expected) {
      expect(handlers[channel]).toBeDefined()
    }
  })

  describe('file:select', () => {
    it('returns null when dialog is canceled', async () => {
      mockShowOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })
      const result = await handlers['file:select']()
      expect(result).toBeNull()
    })

    it('returns file path when file selected', async () => {
      mockShowOpenDialog.mockResolvedValue({ canceled: false, filePaths: ['/path/to/file.txt'] })
      const result = await handlers['file:select']()
      expect(result).toBe('/path/to/file.txt')
    })
  })

  describe('file:read', () => {
    it('rejects non-string filePath', async () => {
      await expect(handlers['file:read']({}, 123)).rejects.toThrow('Invalid file path')
    })

    it('rejects empty filePath', async () => {
      await expect(handlers['file:read']({}, '')).rejects.toThrow('Invalid file path')
    })

    it('rejects paths with null bytes', async () => {
      await expect(handlers['file:read']({}, '/path/\0/file.txt')).rejects.toThrow('Invalid file path')
    })

    it('rejects paths with traversal segments', async () => {
      await expect(handlers['file:read']({}, '/path/../etc/passwd')).rejects.toThrow('Invalid file path')
    })

    it('rejects relative paths', async () => {
      await expect(handlers['file:read']({}, 'relative/path.txt')).rejects.toThrow('Invalid file path')
    })

    it('reads and returns valid file content', async () => {
      mockFs.readFile.mockResolvedValue('file content here')
      const result = await handlers['file:read']({}, '/tmp/test.txt')
      expect(result).toBe('file content here')
    })

    it('does not leak file paths in error messages', async () => {
      mockFs.readFile.mockRejectedValue(new Error('ENOENT: no such file or directory, open /secret/path/file.txt'))
      await expect(handlers['file:read']({}, '/tmp/test.txt')).rejects.toThrow('Failed to read file')
      await expect(handlers['file:read']({}, '/tmp/test.txt')).rejects.not.toThrow(/secret/)
    })
  })

  describe('file:save', () => {
    it('returns null when dialog is canceled', async () => {
      mockShowSaveDialog.mockResolvedValue({ canceled: true, filePath: null })
      const result = await handlers['file:save']({}, 'test.md', 'content')
      expect(result).toBeNull()
    })

    it('saves and returns path when confirmed', async () => {
      mockShowSaveDialog.mockResolvedValue({ canceled: false, filePath: '/saved/test.md' })
      const result = await handlers['file:save']({}, 'test.md', 'content')
      expect(result).toBe('/saved/test.md')
      expect(mockFs.writeFile).toHaveBeenCalledWith('/saved/test.md', 'content', 'utf-8')
    })
  })

  describe('file:exportPdf', () => {
    it('rejects non-string arguments', async () => {
      await expect(handlers['file:exportPdf']({}, 123, 'content')).rejects.toThrow('Invalid arguments for PDF export')
      await expect(handlers['file:exportPdf']({}, 'file.pdf', 123)).rejects.toThrow('Invalid arguments for PDF export')
    })

    it('returns null when dialog is canceled', async () => {
      mockShowSaveDialog.mockResolvedValue({ canceled: true, filePath: null })
      const result = await handlers['file:exportPdf']({}, 'test.md', 'content')
      expect(result).toBeNull()
    })
  })
})
