import { contextBridge, ipcRenderer } from 'electron'
import { windowChromeFromArgv } from '../src/shared/windowChrome'

type PartialSettings = {
  providerId?: string
  modelId?: string
  temperature?: number
  maxTokens?: number
  theme?: 'dark' | 'light'
  fontSize?: number
  customPromptAddition?: string
  zoomLevel?: number
  apiKeys?: Record<string, string>
  baseUrls?: Record<string, string>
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
  // Window chrome: detected in main (the preload is bundled by Vite, so process.env
  // is not reliable here) and passed in via webPreferences.additionalArguments.
  windowChrome: windowChromeFromArgv(process.argv) ?? 'app',
  platform: process.platform,

  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),

  // App-drawn resize (grab strips on the visible panel edge)
  windowGetBounds: () => ipcRenderer.invoke('window:get-bounds'),
  windowSetBounds: (bounds: { x: number; y: number; width: number; height: number }) =>
    ipcRenderer.invoke('window:set-bounds', bounds),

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
  setProviderKey: (providerId: string, key: string) =>
    ipcRenderer.invoke('providers:setKey', providerId, key),
  setProviderBaseUrl: (providerId: string, baseUrl: string) =>
    ipcRenderer.invoke('providers:setBaseUrl', providerId, baseUrl),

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

  // ── AI Modal v2.0.0-lite ──────────────────────────────────────────
  aiProbe: (providerId: string, modelId: string) =>
    ipcRenderer.invoke('ai:probe', providerId, modelId),
  aiDiagnostics: () => ipcRenderer.invoke('ai:diagnostics'),
  aiRefreshModelCache: () => ipcRenderer.invoke('ai:refreshModelCache'),
  aiRescanEnv: () => ipcRenderer.invoke('ai:rescanEnv'),
  aiExportSettings: () => ipcRenderer.invoke('ai:exportSettings'),
  aiImportSettings: () => ipcRenderer.invoke('ai:importSettings'),
})

// TypeScript declarations are defined in src/global.d.ts — no duplicate declaration needed here.
