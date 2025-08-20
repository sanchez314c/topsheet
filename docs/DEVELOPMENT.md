# Development Guide

How to set up a dev environment and work on TopSheet.

---

## Setup

Follow [INSTALLATION.md](INSTALLATION.md) first, then come back here.

---

## Dev Commands

```bash
# Start Electron app with hot reload (Vite + Electron together)
npm run electron:dev

# Or use the platform-specific run script (recommended — handles cleanup)
./run-source-linux.sh
./run-source-mac.sh
run-source-windows.bat

# Vite dev server only (no Electron, useful for UI-only work)
npm run dev

# Type-check without building
npx tsc --noEmit

# Build React app (does not package Electron)
npm run build

# Preview production React build
npm run preview
```

The dev server runs on port **54254** (configured in `vite.config.ts`). Hot reload works for renderer process changes. Main process changes (`electron/`) require a full restart.

---

## Project Layout

```
transcript-topsheet/
├── electron/                        # Electron main process (Node.js)
│   ├── main.ts                      # App lifecycle, window creation, IPC registration
│   ├── preload.ts                   # contextBridge — exposes electronAPI to renderer
│   └── ipc/                         # IPC handler modules
│       ├── claudeHandler.ts         # transcript:process, llm:test
│       ├── fileHandler.ts           # file:select, file:read, file:save, file:exportPdf
│       ├── settingsHandler.ts       # settings:*, providers:*, history:*
│       └── providers/
│           ├── types.ts             # AIProvider, AIModel interfaces, SUPPORTED_PROVIDERS, FALLBACK_MODELS
│           ├── providerService.ts   # getAvailableProviders(), refreshProviderModels()
│           └── llmService.ts        # callLLM() — routes to 8 provider implementations
│
├── src/                             # Renderer process (React + TypeScript)
│   ├── main.tsx                     # React DOM entry point
│   ├── App.tsx                      # Root component (upload, results, history, about)
│   ├── global.d.ts                  # Window.electronAPI type declarations
│   ├── components/
│   │   ├── settings/Settings.tsx    # Settings modal (provider/model/params)
│   │   └── transcript/UploadZone.tsx # Drag-and-drop file upload component
│   └── styles/globals.css           # Dark Neo Glass design token system
│
├── prompts/
│   └── digest-prompt.md             # System prompt loaded by claudeHandler at runtime
│
├── scripts/
│   ├── BUILD.sh                     # Simple build wrapper
│   ├── compile-build-dist-universal.sh  # Universal cross-platform build script
│   └── digest-transcript.sh         # CLI tool for processing transcripts without GUI
│
├── run-source-linux.sh              # Dev launcher for Linux (handles sandbox/ports)
├── run-source-mac.sh                # Dev launcher for macOS
├── run-source-windows.bat           # Dev launcher for Windows
│
├── vite.config.ts                   # Vite + vite-plugin-electron config
├── tailwind.config.js               # Tailwind CSS config with Neo Glass colors
├── tsconfig.json                    # TypeScript config (renderer)
└── tsconfig.node.json               # TypeScript config (main process)
```

---

## IPC Architecture

Electron requires all Node.js code in the main process. The renderer (React) communicates via IPC through a typed bridge:

```
React (renderer) → window.electronAPI.someMethod()
    → contextBridge (electron/preload.ts)
    → ipcRenderer.invoke('channel:name', ...args)
    → ipcMain.handle('channel:name', handler) in main process
    → returns result back to renderer
```

All IPC channels are declared in `electron/preload.ts` and typed in `src/global.d.ts`.

**Active IPC channels:**

| Channel | Handler File | Description |
|---------|-------------|-------------|
| `minimize-window` | main.ts | Minimize the window |
| `maximize-window` | main.ts | Toggle maximize/restore |
| `close-window` | main.ts | Close the window |
| `app:getVersion` | main.ts | Returns app version string |
| `app:getPlatform` | main.ts | Returns process.platform |
| `app:openExternal` | main.ts | Opens URL in default browser (validated) |
| `app:print` | settingsHandler.ts | Print current window |
| `file:select` | fileHandler.ts | Opens file picker dialog |
| `file:read` | fileHandler.ts | Reads file contents |
| `file:save` | fileHandler.ts | Save dialog + write file |
| `file:exportPdf` | fileHandler.ts | Generates PDF from markdown content |
| `transcript:process` | claudeHandler.ts | Sends transcript to LLM, returns topsheet |
| `llm:test` | claudeHandler.ts | Tests current LLM connection |
| `providers:getAll` | settingsHandler.ts | Returns all providers with availability |
| `providers:refreshModels` | settingsHandler.ts | Re-fetches models for a provider |
| `providers:test` | settingsHandler.ts | Tests a specific provider/model |
| `settings:getAll` | settingsHandler.ts | Returns full settings object |
| `settings:update` | settingsHandler.ts | Saves partial settings update |
| `settings:get` | settingsHandler.ts | Gets single setting by key |
| `settings:set` | settingsHandler.ts | Sets single setting by key |
| `history:save` | settingsHandler.ts | Writes history item to JSON |
| `history:getAll` | settingsHandler.ts | Reads all history items |
| `history:get` | settingsHandler.ts | Reads single history item by ID |
| `history:delete` | settingsHandler.ts | Deletes history item file |

---

## Data Storage

The app uses file-based storage (not SQLite, despite `better-sqlite3` being in package.json).

- **Settings**: `~/.config/topsheet/settings.json`
- **History items**: `~/.config/topsheet/history/{id}.json`

Each history item stores the full original transcript and the generated topsheet.

Default settings:
```typescript
{
  providerId: 'zai',
  modelId: 'glm-4.7',
  temperature: 0.7,
  maxTokens: 16000,
  theme: 'dark',
  fontSize: 14,
  customPromptAddition: ''
}
```

---

## The Digest Prompt

`prompts/digest-prompt.md` is the core AI prompt. It's loaded at runtime by `claudeHandler.ts` when processing a transcript. The prompt instructs the LLM to produce structured markdown output with sections for executive summary, topics, ideas, wins, problems, career insights, key quotes, tools, action items, tags, and future value.

The prompt is written in first-person-to-Jason style ("trusted colleague summarizing what happened"). You can append custom instructions per-session via the `customPromptAddition` setting in the Settings panel.

---

## Adding a New LLM Provider

1. Add the provider definition to `SUPPORTED_PROVIDERS` in `electron/ipc/providers/types.ts`
2. Add fallback models to `FALLBACK_MODELS` in `types.ts`
3. Add a `callNewProvider()` function in `electron/ipc/providers/llmService.ts`
4. Add a `case 'newprovider':` in `callLLM()` in `llmService.ts`
5. Add a `fetchNewProviderModels()` function in `providerService.ts`
6. Add a `case 'newprovider':` in both `getAvailableProviders()` and `refreshProviderModels()` in `providerService.ts`
7. Add the env var key to `.env.example`

---

## Testing

The `tests/` directory is a placeholder. No tests exist yet.

Manual testing checklist:
- [ ] App launches and shows welcome screen
- [ ] Settings modal opens, providers load, test connection works
- [ ] File picker dialog opens and accepts .txt/.md files
- [ ] Transcript processes successfully and topsheet displays
- [ ] Copy, export MD, export PDF buttons work
- [ ] Split view toggle shows original transcript
- [ ] History panel shows processed items and loads them on click
- [ ] Window minimize/maximize/close buttons work

---

## Code Style

- TypeScript strict mode — no implicit `any`
- React functional components with hooks
- PascalCase for components, camelCase for functions/variables
- 2-space indentation
- No semicolons are NOT required (check existing code for consistency)
- Complex logic gets comments; obvious code doesn't
