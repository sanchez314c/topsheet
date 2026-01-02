import { contextBridge, ipcRenderer } from 'electron'

type PartialSettings = {
  providerId?: string
  modelId?: string
  temperature?: number
  maxTokens?: number
  theme?: 'dark' | 'light'
  fontSize?: number
  customPromptAddition?: string
}

type HistoryPayload = {
  id: string
  filename: string
  transcript: string
  topsheet: string
  processedAt: string
  provider: string
  model: string
}

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),

  // App info
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  getPlatform: () => ipcRenderer.invoke('app:getPlatform'),

  // File operations
  selectFile: () => ipcRenderer.invoke('file:select'),
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  saveFile: (filename: string, content: string) => ipcRenderer.invoke('file:save', filename, content),
  exportPdf: (filename: string, content: string) => ipcRenderer.invoke('file:exportPdf', filename, content),

  // Transcript processing
  processTranscript: (content: string, filename: string) =>
    ipcRenderer.invoke('transcript:process', content, filename),

  // Provider management
  getProviders: () => ipcRenderer.invoke('providers:getAll'),
  refreshProviderModels: (providerId: string) => 
    ipcRenderer.invoke('providers:refreshModels', providerId),
  testProvider: (providerId: string, modelId: string) =>
    ipcRenderer.invoke('providers:test', providerId, modelId),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:getAll'),
  updateSettings: (settings: PartialSettings) => ipcRenderer.invoke('settings:update', settings),
  getSetting: (key: string) => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: unknown) => ipcRenderer.invoke('settings:set', key, value),

  // LLM test
  testLLM: () => ipcRenderer.invoke('llm:test'),

  // History management
  saveHistory: (item: HistoryPayload) => ipcRenderer.invoke('history:save', item),
  getHistory: () => ipcRenderer.invoke('history:getAll'),
  getHistoryItem: (id: string) => ipcRenderer.invoke('history:get', id),
  deleteHistory: (id: string) => ipcRenderer.invoke('history:delete', id),

  // Print
  print: () => ipcRenderer.invoke('app:print'),

  // External links (protocol-validated in main process)
  openExternal: (url: string) => ipcRenderer.invoke('app:openExternal', url),
})

// TypeScript declarations are defined in src/global.d.ts — no duplicate declaration needed here.
