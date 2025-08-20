# API Reference

The `window.electronAPI` bridge exposed by `electron/preload.ts` via `contextBridge`.

All methods return Promises (they use `ipcRenderer.invoke`).

---

## Window Controls

### `minimizeWindow()`
Minimizes the app window.

### `maximizeWindow()`
Toggles maximize/restore on the window.

### `closeWindow()`
Closes the app window.

### `getVersion(): Promise<string>`
Returns the app version string (e.g. `"1.0.0"`).

### `getPlatform(): Promise<string>`
Returns `process.platform` (e.g. `"linux"`, `"darwin"`, `"win32"`).

### `openExternal(url: string): Promise<void>`
Opens a URL in the system default browser. Only `http:` and `https:` protocols are allowed. Invalid or disallowed URLs are silently ignored.

---

## File Operations

### `selectFile(): Promise<string | null>`
Opens a native file picker dialog filtered to `.txt` and `.md` files. Returns the selected file path, or `null` if cancelled.

### `readFile(filePath: string): Promise<string>`
Reads a file at `filePath` and returns its UTF-8 text content. Throws if the file doesn't exist or is unreadable.

### `saveFile(filename: string, content: string): Promise<string | null>`
Opens a save dialog with `filename` as the suggested name, filtered to `.md` and `.txt`. Writes `content` to the chosen path. Returns the saved path, or `null` if cancelled.

### `exportPdf(filename: string, content: string): Promise<string | null>`
Opens a save dialog for `.pdf` files. Renders `content` into styled HTML in a hidden Electron window and exports it to PDF using Chromium's print-to-PDF. Returns the saved path, or `null` if cancelled.

Note: the PDF renderer currently wraps content in `<pre>` tags — markdown syntax is not rendered to formatted HTML in the PDF output.

---

## Transcript Processing

### `processTranscript(content: string, filename: string): Promise<TranscriptResult>`
Sends `content` to the configured LLM provider with the digest prompt loaded from `prompts/digest-prompt.md`. Returns:

```typescript
interface TranscriptResult {
  filename: string
  originalPath: string
  processed: boolean
  topsheet: string       // Markdown string with full analysis
  processedAt: string    // ISO 8601 timestamp
  provider: string       // e.g. "zai", "anthropic"
  model: string          // e.g. "glm-4.7", "claude-sonnet-4"
  tokens: {
    input: number
    output: number
  }
}
```

Throws if the API key is not set, the provider is unreachable, or the request fails.

---

## Provider Management

### `getProviders(): Promise<AIProvider[]>`
Returns all 8 supported providers, each with availability status and model list.

```typescript
interface AIProvider {
  id: string
  name: string
  available: boolean    // true if env key is set
  models: AIModel[]     // empty if unavailable
}

interface AIModel {
  id: string
  name: string
  contextWindow?: number
  maxOutput?: number
  description?: string
}
```

Unavailable providers have `models: []`. Models are fetched live from each provider's API; if that fails, `FALLBACK_MODELS` from `types.ts` is used.

### `refreshProviderModels(providerId: string): Promise<AIModel[]>`
Re-fetches the model list for a specific provider from the API. Returns the updated model array.

### `testProvider(providerId: string, modelId: string): Promise<TestResult>`
Sends a "Connection successful!" probe to the specified provider and model. Returns:

```typescript
interface TestResult {
  success: boolean
  response?: string
  error?: string
}
```

---

## Settings

### `getSettings(): Promise<Settings>`
Returns the full settings object from `~/.config/topsheet/settings.json`. Falls back to defaults if the file doesn't exist.

```typescript
interface Settings {
  providerId: string
  modelId: string
  temperature: number
  maxTokens: number
  theme: 'dark' | 'light'
  fontSize: number
  customPromptAddition: string
}
```

### `updateSettings(settings: Partial<Settings>): Promise<Settings>`
Merges `settings` into the stored settings and writes to disk. Returns the full updated settings object.

### `getSetting(key: string): Promise<any>`
Returns the value of a single settings key.

### `setSetting(key: string, value: any): Promise<void>`
Sets a single settings key. No key validation is currently performed.

### `testLLM(): Promise<LLMTestResult>`
Tests the currently configured provider/model combination. Returns:

```typescript
interface LLMTestResult {
  success: boolean
  provider?: string
  model?: string
  response?: string
  error?: string
}
```

---

## History

### `saveHistory(item: HistoryItem): Promise<boolean>`
Writes a history entry to `~/.config/topsheet/history/{item.id}.json`.

```typescript
interface HistoryItem {
  id: string           // Timestamp string (Date.now().toString())
  filename: string
  transcript: string   // Full original transcript text
  topsheet: string     // Full generated topsheet markdown
  processedAt: string  // ISO 8601 timestamp
  provider: string
  model: string
}
```

### `getHistory(): Promise<HistoryItem[]>`
Returns all history items sorted newest-first. Reads all `.json` files from `~/.config/topsheet/history/`.

### `getHistoryItem(id: string): Promise<HistoryItem | null>`
Returns a single history item by ID, or `null` if not found.

### `deleteHistory(id: string): Promise<boolean>`
Deletes the history file for `id`. Returns `true` on success.

---

## Print

### `print(): Promise<void>`
Invokes the native Chromium print dialog on the focused window with `printBackground: true`.
