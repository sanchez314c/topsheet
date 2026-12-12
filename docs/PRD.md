# Product Requirements Document

**TopSheet** — Chat Intelligence Platform
Version: 1.0.0
Author: J. Michaels
Updated: 2026-04-17

---

## Overview

TopSheet is a desktop app that transforms AI chat transcripts (`.txt` or `.md` files) into structured intelligence documents called "topsheets." It addresses the problem that valuable insights buried in long AI conversations are hard to find, reference, or act on later.

The primary user is someone who has many AI conversations, wants to extract and archive the insights, and needs those insights organized for future reference.

---

## Problem Statement

AI chat sessions are valuable but perishable. A productive session with Claude or ChatGPT might contain:
- Business ideas and market insights
- Technical solutions and code patterns
- Career advice and skill development paths
- Action items and decisions

These get lost in long chat histories, buried under noise, and are difficult to search or cross-reference. Copy-pasting into notes apps loses structure. There's no standard format for "AI conversation knowledge."

---

## Solution

TopSheet provides a desktop app that:
1. Accepts raw transcript files via drag-and-drop or file picker
2. Sends them to an LLM with a structured digest prompt
3. Returns a formatted "topsheet" markdown document with organized sections
4. Saves the result to a local history for future reference

---

## Core Features (v1.0.0 — Implemented)

### Transcript Processing
- Upload `.txt` or `.md` files via file picker dialog
- Send content to configured LLM with structured digest prompt
- Display generated topsheet with collapsible sections by heading
- Show token usage and provider/model used

### Multi-Provider LLM Support
- 8 providers: Z.ai (GLM), Anthropic (Claude), OpenAI, Google (Gemini), Groq, Mistral, xAI (Grok), DeepSeek
- Live model list fetching from provider APIs
- Fallback model lists when API is unreachable
- Connection testing per provider

### Output Actions
- Copy topsheet to clipboard
- Export as `.md` file (save dialog)
- Export as `.pdf` file
- Print via native print dialog
- Split-view: original transcript alongside topsheet

### History
- All processed transcripts saved to `~/.config/topsheet/history/`
- History panel with date and provider info
- Click to reload any previous result
- Delete individual history items

### Settings
- Provider and model selection
- Temperature and max output tokens controls
- Custom prompt addition for per-user instruction tuning
- Font size adjustment for output display

### UI
- Dark Neo Glass design (frameless transparent window)
- Custom title bar with window controls
- About dialog with version info and GitHub link

---

## Planned Features (Not Yet Implemented)

### Phase 2: Cross-Conversation Intelligence
- **Transcript library** — grid/list view of all processed transcripts with search and filter
- **Pattern tracking** — identify recurring concepts, themes, and topics across multiple sessions
- **Timeline view** — see how ideas evolved chronologically

### Phase 3: Synthesis
- **Knowledge graph** — visual map of connected concepts using React Flow
- **Business opportunity synthesis** — AI identifies actionable ideas from cross-chat analysis
- **Charts** — concept frequency, topic distribution using Recharts

### Phase 4: Polish
- **SQLite storage** — replace JSON file history with indexed database
- **Error boundary** — recover from React render errors gracefully
- **API call timeouts** — prevent indefinite hangs on slow providers
- **Batch processing** — queue multiple transcripts for processing

---

## Non-Goals

- Cloud sync or multi-device access
- Collaboration or sharing features
- Real-time chat integration (processing happens on exported transcripts)
- Mobile apps
- Web-based version

---

## Technical Constraints

- Desktop app only (Electron)
- All data local to user's machine
- No telemetry
- User provides their own LLM API keys
- Cross-platform: macOS, Windows, Linux

---

## Success Metrics

- Transcript processes to topsheet in under 30 seconds
- App loads and is interactive within 2 seconds
- Settings test connection responds in under 5 seconds
- History loads in under 1 second for up to 100 items

---

## Technical X-Ray (Pipeline Step 1)

### File Inventory
| Category | Count | LOC | Files |
|----------|-------|-----|-------|
| Electron main | 1 | 145 | `electron/main.ts` |
| Electron preload | 1 | 74 | `electron/preload.ts` |
| IPC handlers | 3 | 562 | `claudeHandler.ts`, `fileHandler.ts`, `settingsHandler.ts` |
| Provider layer | 3 | 823 | `llmService.ts`, `providerService.ts`, `types.ts` |
| React renderer | 4 | 1614 | `App.tsx` (979), `main.tsx` (10), `global.d.ts` (104), `components/settings/Settings.tsx` (521) |
| Styles | 1 | — | `globals.css` |
| Tests (Vitest) | 6 | — | `App.test.ts`, `claudeHandler.test.ts`, `fileHandler.test.ts`, `settingsHandler.test.ts`, `llmService.test.ts`, `providerService.test.ts` |
| Config | 4 | — | `vite.config.ts`, `tailwind.config.js`, `tsconfig.json`, `postcss.config.js` |
| Build scripts | 3 | — | `run-source-linux.sh`, `run-source-mac.sh`, `scripts/BUILD.sh` |

### Architecture Summary
- **Main process** (Node.js): Window management, IPC handlers, file I/O, LLM API calls
- **Preload** (contextBridge): Secure IPC bridge with typed API surface
- **Renderer** (React): Single-page app, no router, modal-based navigation
- **Storage**: File-based JSON in `~/.config/topsheet/` (settings + history)
- **Security**: CSP headers, context isolation, protocol-validated external links, path traversal prevention

### Entry Points
- Dev: `npm run dev` (Vite + vite-plugin-electron on port 55391)
- Build: `npm run build` (tsc + vite build)
- Package: `npm run electron:build` (electron-builder)
- Run from source: `./run-source-linux.sh`

### Key Dependencies
- Runtime: `@anthropic-ai/sdk`, `react`, `react-dom`, `react-markdown`, `remark-gfm`, `lucide-react`
- Dev: `electron 28.3.3`, `electron-builder`, `vite 5`, `vite-plugin-electron`, `typescript 5`, `tailwindcss 3`

### Design System
- Custom "Dark Neo Glass" token system (~140 CSS variables)
- Frameless transparent window with custom title bar
- Glass morphism cards with layered shadows
- Teal/blue/purple accent palette on dark void background

### Current State Assessment
- v1.0.0, core feature complete (upload, process, history, settings, export)
- Test coverage: 85 tests across 6 suites (Vitest, node environment), ~80%+ function coverage on IPC/provider layer
- UploadZone removed 2026-03-28 (upload uses native file dialog exclusively)
- CLAUDE.md dependency list aligned with package.json (no phantom deps)
- `analyze/` directory contains sample transcripts, not code
- Pipeline audit history: 3 full runs (2026-03-28, 2026-04-10, 2026-04-17), zero outstanding HIGH/MEDIUM security findings
