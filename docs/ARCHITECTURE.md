# Architecture

TopSheet is an Electron desktop application. This document covers the actual implementation as of v1.0.0.

---

## Overview

TopSheet uses the standard Electron two-process model:

- **Main process** (Node.js): file I/O, LLM API calls, settings storage, window management
- **Renderer process** (React): all UI, state management, user interaction

Communication between them is entirely via IPC using Electron's `contextBridge` — the renderer has no direct Node.js access.

```
┌──────────────────────────────────────────────────────────────────┐
│                    MAIN PROCESS (Node.js)                         │
│                                                                   │
│  electron/main.ts         — window lifecycle, window controls    │
│  electron/preload.ts      — contextBridge API surface            │
│  electron/ipc/            — handler modules                      │
│    claudeHandler.ts       — transcript:process, llm:test         │
│    fileHandler.ts         — file:select/read/save/exportPdf      │
│    settingsHandler.ts     — settings, providers, history CRUD    │
│    providers/             — multi-provider LLM abstraction       │
│      types.ts             — AIProvider/AIModel interfaces        │
│      providerService.ts   — provider/model availability          │
│      llmService.ts        — callLLM() + 8 provider functions     │
└──────────────────────────┬───────────────────────────────────────┘
                           │ IPC via contextBridge (window.electronAPI)
┌──────────────────────────▼───────────────────────────────────────┐
│                  RENDERER PROCESS (React + Vite)                  │
│                                                                   │
│  src/main.tsx             — React DOM entry point                 │
│  src/App.tsx              — root component (all app state)        │
│  src/components/          — UI components                         │
│    settings/Settings.tsx  — settings modal                        │
│    transcript/UploadZone.tsx — drag-and-drop uploader             │
│  src/styles/globals.css   — Dark Neo Glass design token system    │
└──────────────────────────────────────────────────────────────────┘
```

---

## LLM Provider System

The provider system is a clean abstraction over 8 different LLM APIs. All providers return the same `LLMResponse` interface:

```typescript
interface LLMResponse {
  content: string      // The model's text output
  inputTokens: number  // Tokens consumed from prompt
  outputTokens: number // Tokens generated
  model: string        // Model ID echoed back
}
```

`callLLM()` in `llmService.ts` switches on `providerId` and routes to the appropriate provider function. Each function reads its API key from environment variables and makes a direct `fetch()` call (except Anthropic, which uses the official `@anthropic-ai/sdk`).

**Supported providers:**

| Provider | Env Key | Model Examples |
|----------|---------|---------------|
| Z.ai (GLM) | `ZAI_API_KEY` | glm-4.7, glm-4.6, glm-4.5 |
| Anthropic | `ANTHROPIC_API_KEY` | claude-sonnet-4, claude-3-5-sonnet |
| OpenAI | `OPENAI_API_KEY` | gpt-4o, gpt-4o-mini, o1-preview |
| Google | `GEMINI_API_KEY` | gemini-2.0-flash, gemini-1.5-pro |
| Groq | `GROQ_API_KEY` | llama-3.3-70b, mixtral-8x7b |
| Mistral | `MISTRAL_API_KEY` | mistral-large, codestral |
| xAI | `XAI_API_KEY` | grok-beta, grok-2 |
| DeepSeek | `DEEPSEEK_API_KEY` | deepseek-chat, deepseek-reasoner |

Model lists are fetched live from provider APIs when the settings panel opens. If a fetch fails, `FALLBACK_MODELS` in `types.ts` is used instead. Providers without a configured API key show as "unavailable" in settings.

---

## Data Flow: Transcript Processing

```
User clicks "Upload Your First Transcript"
    │
    ▼
window.electronAPI.selectFile()
    → IPC: file:select
    → dialog.showOpenDialog() (main)
    → returns file path string
    │
    ▼
window.electronAPI.readFile(filePath)
    → IPC: file:read
    → fs.readFile() (main)
    → returns file content string
    │
    ▼
window.electronAPI.processTranscript(content, filename)
    → IPC: transcript:process
    → claudeHandler.ts (main)
    → loads prompts/digest-prompt.md
    → loads settings from ~/.config/topsheet/settings.json
    → appends customPromptAddition if set
    → callLLM({ providerId, modelId, prompt, ... })
        → provider function → external API → response
    → returns { filename, topsheet, processedAt, provider, model, tokens }
    │
    ▼
App.tsx sets result state
    → parseIntoSections() splits topsheet markdown by ## headings
    → CollapsibleSection renders each section (first 3 open by default)
    → ReactMarkdown renders markdown content with remark-gfm
    │
    ▼
window.electronAPI.saveHistory(historyItem)
    → IPC: history:save
    → writes to ~/.config/topsheet/history/{timestamp}.json
```

---

## Window Design

The Electron window is frameless and transparent:

```typescript
new BrowserWindow({
  frame: false,           // No OS window chrome
  transparent: true,      // Alpha channel
  backgroundColor: '#00000000',
  hasShadow: false,       // CSS handles all shadows
})
```

A 16px `body` padding creates visible desktop gap around the floating glass panel. The title bar is `webkit-app-region: drag` for window dragging. Interactive leaf elements (`button`, `input`, etc.) are explicitly excluded from the drag region.

Linux requires special Chromium flags set before `app.ready`:
```typescript
app.commandLine.appendSwitch('no-sandbox')
app.commandLine.appendSwitch('enable-transparent-visuals')
app.commandLine.appendSwitch('disable-gpu-compositing')
app.commandLine.appendSwitch('disable-gpu-sandbox')
```

A 300ms delay before `.show()` on Linux ensures transparent visual initialization completes before the window appears.

---

## Settings Storage

Settings are stored in plain JSON (not encrypted, not using `electron-store` despite the package being installed):

- **Location**: `~/.config/topsheet/settings.json`
- **History**: `~/.config/topsheet/history/{id}.json`

The settings schema:
```typescript
interface Settings {
  providerId: string          // 'zai' | 'anthropic' | 'openai' | etc.
  modelId: string             // model ID string from provider
  temperature: number         // 0.0 to 1.0, default 0.7
  maxTokens: number           // max output tokens, default 16000
  theme: 'dark' | 'light'     // UI theme, default 'dark'
  fontSize: number            // output font size px, default 14
  customPromptAddition: string // appended to digest prompt, default ''
}
```

---

## CSS Design System

`src/styles/globals.css` defines 140+ CSS custom properties covering the entire visual language:

- **Backgrounds**: `--bg-void` (#0a0b0e) through `--bg-modal`
- **Typography**: `--text-primary` (#e8e8ec) through `--text-dim`
- **Accents**: `--accent-teal` (#14b8a6), `--accent-blue`, `--accent-purple`
- **Glass effects**: `--glass-bg`, `--glass-border`, `--glass-highlight`
- **Shadows**: 5-tier system from `--shadow-sm` to `--shadow-xl` plus glow variants
- **Gradients**: `--gradient-primary`, `--gradient-card`, `--gradient-header`, etc.
- **Spacing, radius, font-size, transition** tokens

The `.glass-card`, `.glass-card-hero`, and `.glass-panel` classes form the card hierarchy. `.app-container` is the root panel with `border-radius: 20px` that creates the floating effect.

---

## Build System

Vite handles both the React renderer and the Electron main process compilation via `vite-plugin-electron`:

```
vite build
    ├── dist/           ← React app (renderer)
    └── dist-electron/  ← Compiled Electron main + preload
```

`electron-builder` packages the compiled output into platform installers:

```
electron-builder
    └── release/
        ├── TopSheet-1.0.0.AppImage     (Linux)
        ├── topsheet_1.0.0_amd64.deb    (Linux)
        ├── TopSheet-1.0.0.dmg          (macOS)
        └── TopSheet Setup 1.0.0.exe    (Windows)
```

Build config is in `package.json` under the `"build"` key. App ID is `com.topsheet.app`.

---

## Known Architecture Gaps

These are documented in the audit report (`archive/AUDIT_REPORT.md`):

- `better-sqlite3`, `zustand`, `react-router-dom`, `react-flow-renderer`, `recharts` are in `package.json` but never imported
- SQLite integration planned but not implemented — storage is file-based JSON
- No React error boundary — a render crash shows a blank screen
- History storage embeds full transcript content in each JSON file (won't scale to hundreds of entries)
- `process.env.HOME` used for settings path instead of `os.homedir()` (breaks on Windows)
