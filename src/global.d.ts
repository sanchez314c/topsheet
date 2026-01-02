interface HistoryItem {
  id: string
  filename: string
  transcript: string
  topsheet: string
  processedAt: string
  provider: string
  model: string
}

interface AppSettings {
  providerId: string
  modelId: string
  temperature: number
  maxTokens: number
  theme: 'dark' | 'light'
  fontSize: number
  customPromptAddition: string
}

interface ElectronAPI {
  // Window controls
  minimizeWindow: () => Promise<void>
  maximizeWindow: () => Promise<void>
  closeWindow: () => Promise<void>

  // App info
  getVersion: () => Promise<string>
  getPlatform: () => Promise<string>

  // File operations
  selectFile: () => Promise<string | null>
  readFile: (filePath: string) => Promise<string>
  saveFile: (filename: string, content: string) => Promise<string | null>
  exportPdf: (filename: string, content: string) => Promise<string | null>

  // Transcript processing
  processTranscript: (content: string, filename: string) => Promise<{
    filename: string
    topsheet: string
    processedAt: string
    provider: string
    model: string
    tokens: {
      input: number
      output: number
    }
  }>

  // Provider management
  getProviders: () => Promise<Array<{
    id: string
    name: string
    available: boolean
    models: Array<{
      id: string
      name: string
      contextWindow?: number
      maxOutput?: number
    }>
  }>>
  refreshProviderModels: (providerId: string) => Promise<Array<{
    id: string
    name: string
    contextWindow?: number
    maxOutput?: number
  }>>
  testProvider: (providerId: string, modelId: string) => Promise<{
    success: boolean
    response?: string
    error?: string
  }>

  // Settings
  getSettings: () => Promise<AppSettings>
  updateSettings: (settings: Partial<AppSettings>) => Promise<AppSettings>
  getSetting: (key: string) => Promise<unknown>
  setSetting: (key: string, value: unknown) => Promise<void>

  // LLM test
  testLLM: () => Promise<{
    success: boolean
    provider?: string
    model?: string
    response?: string
    error?: string
  }>

  // History management
  saveHistory: (item: HistoryItem) => Promise<boolean>
  getHistory: () => Promise<HistoryItem[]>
  getHistoryItem: (id: string) => Promise<HistoryItem | null>
  deleteHistory: (id: string) => Promise<boolean>

  // Print
  print: () => Promise<void>

  // External links (protocol-validated in main process)
  openExternal: (url: string) => Promise<void>
}

interface Window {
  electronAPI?: ElectronAPI
}
