// Type declarations for the renderer-side electronAPI bridge.
// Universal API Provider Stack v2.0.0.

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
  zoomLevel: number
  apiKeys: Record<string, string>
  baseUrls: Record<string, string>
}

interface NormalizedModel {
  id: string
  name: string
  contextWindow?: number
  maxOutput?: number
  supportedParams?: string[]  // From OpenRouter data[].supported_parameters
}

interface ProviderShape {
  id: string
  name: string
  envKey: string
  defaultBaseUrl: string
  authType: 'bearer' | 'x-api-key' | 'oauth-bearer' | 'none'
  providerType: 'api-key' | 'subscription' | 'local'
  available: boolean
  keySource: 'override' | 'env' | 'oauth-file' | 'none'
  maskedKey: string
  resolvedBaseUrl: string
  models: NormalizedModel[]
}

// Universal test probe result (spec v2.0.0)
interface TestResult {
  ok: boolean
  ms: number
  httpStatus?: number
  errorClass?: 'auth' | 'offline' | 'timeout' | 'param' | 'rate' | 'server' | 'unknown'
  errorMessage?: string
  timestamp: number
}

// Diagnostics payload for AI Modal Tab 2 (About) — LITE variant
interface AIModalDiagnostics {
  specVersion: string
  providersConfigured: number
  providersConnected: number
  totalModels: number
  envVarSource: string
  settingsStorePath: string
  tokenCacheLocation: string
}

interface ElectronAPI {
  // Window chrome — who draws the frameless window's edge ('compositor' on Hyprland,
  // 'app' everywhere else). Detected in main, passed through the preload.
  windowChrome: 'compositor' | 'app'
  platform: string

  // Window controls
  minimizeWindow: () => Promise<void>
  maximizeWindow: () => Promise<void>
  closeWindow: () => Promise<void>

  // App-drawn resize (grab strips on the visible panel edge)
  windowGetBounds: () => Promise<{ x: number; y: number; width: number; height: number } | null>
  windowSetBounds: (bounds: { x: number; y: number; width: number; height: number }) => Promise<void>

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
  getProviders: () => Promise<ProviderShape[]>
  refreshProviderModels: (providerId: string) => Promise<NormalizedModel[]>
  testProvider: (providerId: string, modelId: string) => Promise<{
    success: boolean
    response?: string
    error?: string
  }>
  setProviderKey: (providerId: string, key: string) => Promise<boolean>
  setProviderBaseUrl: (providerId: string, baseUrl: string) => Promise<boolean>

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

  // ── AI Modal v2.0.0-lite ────────────────────────────────────────────
  // Test probe with wall-clock latency + error classification.
  aiProbe: (providerId: string, modelId: string) => Promise<TestResult>

  // Diagnostics dashboard (Tab 2 About)
  aiDiagnostics: () => Promise<AIModalDiagnostics>

  // Model cache refresh + env var rescan
  aiRefreshModelCache: () => Promise<{ totalModels: number }>
  aiRescanEnv: () => Promise<{ count: number }>

  // Settings import/export (Tab 2 About)
  aiExportSettings: () => Promise<string | null>
  aiImportSettings: () => Promise<{ imported: boolean; error?: string }>
}

interface Window {
  electronAPI?: ElectronAPI
}
