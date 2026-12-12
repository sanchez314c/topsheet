# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**TopSheet** is an Electron desktop application that transforms chat transcripts (from Claude, ChatGPT, or any AI conversation) into structured intelligence. It uses Claude API to digest conversations and extract insights, track patterns across multiple chats, and identify business opportunities.

**Stack**: Electron 28 + React 18 + TypeScript 5 + Vite 5 + Tailwind CSS + File-based JSON storage. LLM layer follows the Universal API Provider Stack (17 providers including Claude Max OAuth).

## Development Commands

```bash
# Development
npm run dev                    # Start Vite dev server only
npm run electron:dev           # Start Electron + Vite with hot reload

# Build
npm run build                  # Build React app (tsc + vite)
npm run electron:build         # Full build + package Electron app

# Distribution
npm run build:mac              # Package for macOS (.dmg)
npm run build:win              # Package for Windows (.exe)
npm run build:linux            # Package for Linux (.AppImage)

# Preview
npm run preview                # Preview production build
```

## Architecture

### Electron Process Model

```
┌─────────────────────────────────────────────────────────────────┐
│                      Main Process (Node.js)                      │
│  electron/main.ts           - App lifecycle, window management  │
│  electron/preload.ts        - IPC bridge (contextBridge)        │
│  electron/ipc/              - IPC handlers                      │
└───────────────────────┬─────────────────────────────────────────┘
                        │ IPC (contextBridge)
┌───────────────────────▼─────────────────────────────────────────┐
│                    Renderer Process (React)                      │
│  src/App.tsx                - Root component                    │
│  src/components/            - UI components                     │
│  src/styles/                - Tailwind CSS                      │
└─────────────────────────────────────────────────────────────────┘
```

### Source Structure

| Directory | Purpose |
|-----------|---------|
| `electron/` | Electron main process |
| `electron/ipc/` | IPC handlers (file operations, Claude API, settings) |
| `electron/ipc/providers/` | LLM provider abstraction layer (8 providers) |
| `src/` | React renderer process |
| `src/components/settings/` | Settings modal component |
| `src/styles/` | Tailwind + Neo-Noir Glass design tokens |
| `prompts/` | AI prompts for transcript digestion |
| `scripts/` | CLI helpers (`digest-transcript.sh`, `BUILD.sh`) |
| `tests/` | Vitest suites (6 files, 85 tests) |
| `analyze/` | Example processed transcript outputs (data, not code) |

### Data Flow

```
User picks transcript via file dialog → IPC `file:open` → main reads file
                                                              ↓
                                            IPC `claude:process` → llmService → provider API
                                                              ↓
UI displays topsheet ← IPC returns TranscriptResult ← Response parsed
                                                              ↓
                                            Appended to ~/.config/topsheet/history/*.json
```

### Key Features

1. **Digest**: Upload .txt/.md transcripts, send to Claude API with digest prompt
2. **Analyze**: Track patterns and concepts across multiple conversations
3. **Synthesize**: Identify business opportunities from cross-chat analysis
4. **Visualize**: Timeline, knowledge graphs, concept clouds

## Environment Variables

```bash
# Claude API key (required for processing)
ANTHROPIC_API_KEY=your_claude_api_key
```

API key stored in `~/.config/topsheet/settings.json` after user configuration in Settings.

## Key Dependencies

### Runtime (dependencies)
- **electron-squirrel-startup**: Squirrel installer hook
- (LLM calls use `fetch` directly per Universal Provider Stack — no per-provider SDK)
- **@tailwindcss/typography**: Prose styling for rendered markdown
- **react** / **react-dom**: UI framework
- **react-markdown**: Render AI-generated markdown responses
- **remark-gfm**: GitHub Flavored Markdown support
- **lucide-react**: Icon library

### Dev / Build (devDependencies)
- **electron**: Desktop framework (v28)
- **vite** + **vite-plugin-electron** / **vite-plugin-electron-renderer**: Build toolchain
- **typescript**: Static typing
- **tailwindcss** + **autoprefixer** + **postcss**: CSS pipeline
- **electron-builder**: Packaging and distribution
- **vitest** + **@vitest/coverage-v8**: Node-environment test runner (6 suites, 85 tests)

> Storage: file-based JSON at `~/.config/topsheet/` (settings + history). No SQLite database.

## Digest Prompt

The core AI prompt is at `prompts/digest-prompt.md`. It instructs Claude to:
- Extract executive summary, topics, ideas, technical wins
- Identify business opportunities and career insights
- Generate suggested chat titles
- Tag with keywords for future search
- Write directly to the user (Jason) in first person

## Build Output

- Built React app: `dist/`
- Electron compiled: `dist-electron/`
- Packaged apps: `release/` (contains mac/win/linux builds)

## Platform Targets

| Platform | Formats |
|----------|---------|
| **macOS** | .dmg, .zip |
| **Windows** | .exe (NSIS), portable |
| **Linux** | .AppImage, .deb |

## CLI Tools

Standalone bash script available for transcript processing without the GUI:

```bash
# Process transcript via CLI
./scripts/digest-transcript.sh input.md output-topsheet.md
```

Requires Claude API key set in environment (`ANTHROPIC_API_KEY`).
