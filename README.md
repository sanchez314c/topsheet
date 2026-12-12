# TopSheet

**Chat Intelligence Platform** — Transform scattered chat transcripts into actionable intelligence.

<p align="center">
  <img src="resources/screenshots/main-app-window.png" alt="TopSheet" width="700">
</p>

![TopSheet](https://img.shields.io/badge/version-1.0.0-blue)
![Electron](https://img.shields.io/badge/Electron-28.3.3-47848F?logo=electron)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3.3-3178C6?logo=typescript)
![License](https://img.shields.io/badge/license-MIT-green)

---

## What is TopSheet?

TopSheet analyzes your chat transcripts (from Claude, ChatGPT, or any AI conversation) and turns them into structured intelligence documents called "topsheets."

- **Extracts Insights**: Digests conversations into structured markdown topsheets
- **Multi-Provider**: Works with 17 LLM providers via the Universal Provider Stack (Anthropic API, Claude Max, DeepSeek, Groq, HuggingFace, META, Mistral, Moonshot, NVIDIA NIM, Ollama, OpenAI, OpenRouter, Perplexity, Pi.ai, Together.AI, xAI, Z.ai)
- **Private**: All data stays on your machine. You provide your own API keys.
- **Exports**: Copy, save as markdown, save as PDF, print
- **History**: Every processed transcript saved locally for reload and reference

Built with **Electron + React + TypeScript** for macOS, Windows, and Linux.

---

## Quick Start

### Prerequisites

- Node.js 20.x or higher
- npm 10.x or higher

### Installation

```bash
git clone https://github.com/sanchez314c/topsheet.git
cd topsheet
npm install
npm run electron:dev
```

The app launches in development mode with hot reload enabled.

---

## Build for Distribution

```bash
npm run electron:build    # Build for current platform
npm run build:mac         # macOS (.dmg, .zip)
npm run build:win         # Windows (.exe NSIS, portable)
npm run build:linux       # Linux (.AppImage, .deb)
```

Output goes to the `release/` directory.

---

## Project Structure

```
topsheet/
├── electron/                # Electron main process
│   ├── main.ts              # App lifecycle + window management
│   ├── preload.ts           # IPC bridge (contextBridge)
│   └── ipc/                 # IPC handlers
│       ├── claudeHandler.ts
│       ├── fileHandler.ts
│       ├── settingsHandler.ts
│       └── providers/       # LLM provider layer
│           ├── llmService.ts
│           ├── providerService.ts
│           └── types.ts
│
├── src/                     # React renderer process
│   ├── App.tsx              # Root component
│   ├── main.tsx             # React entry
│   ├── global.d.ts          # TypeScript globals
│   ├── components/
│   │   └── settings/
│   │       └── Settings.tsx
│   └── styles/
│       └── globals.css
│
├── prompts/                 # AI prompts
│   └── digest-prompt.md     # Topsheet generation prompt
│
├── scripts/                 # Build + CLI helpers
│   ├── BUILD.sh
│   └── digest-transcript.sh # Standalone CLI digester
│
├── tests/                   # Vitest suites (85 tests, 6 files)
└── docs/                    # 25 documentation files
```

---

## Features

### v1.0.0 (Current — Complete)
- [x] Transcript upload via file picker (.txt, .md)
- [x] Multi-provider LLM processing (8 providers)
- [x] Structured topsheet output with collapsible sections
- [x] Copy / export markdown / export PDF / print
- [x] Split-view original-vs-topsheet
- [x] Per-transcript history with reload and delete
- [x] Settings panel (provider, model, temperature, max tokens, custom prompt addition)
- [x] Connection testing per provider
- [x] Neo-Noir Glass design system

### v1.1.0 (Planned)
- [ ] Transcript library grid/list view with search and filter
- [ ] Cross-chat pattern tracking (recurring concepts + themes)
- [ ] Timeline visualization of idea evolution

### v1.2.0 (Roadmap)
- [ ] Knowledge graph (React Flow)
- [ ] Business opportunity synthesis across history
- [ ] Concept frequency + topic distribution charts

---

## Tech Stack

**Frontend**
- React 18 + TypeScript 5
- Tailwind CSS 3 + custom Neo-Noir Glass token system (~140 CSS vars)
- Lucide React (icons)
- react-markdown + remark-gfm

**Backend (Electron Main Process)**
- Electron 28.3.3
- Node.js 20+
- @anthropic-ai/sdk (Claude integration; other providers use direct fetch)

**Storage**
- File-based JSON at `~/.config/topsheet/` (settings + history)
- No database, no telemetry, no cloud sync

**Build**
- Vite 5 + vite-plugin-electron
- electron-builder
- TypeScript strict mode
- Vitest (node-environment testing)

---

## Scripts

```bash
npm run dev              # Vite dev server only
npm run electron:dev     # Vite + Electron with hot reload
npm run build            # tsc + vite build (renderer + main + preload bundles)
npm run electron:build   # Full build + package
npm run preview          # Preview production build
npm test                 # Run Vitest suites
npm run test:coverage    # Run with coverage report
```

---

## Usage

1. **Launch TopSheet**
2. **Configure provider** — Open Settings, select provider, paste API key, test connection
3. **Upload transcript** — Click the upload area, pick a `.txt` or `.md` file
4. **View topsheet** — Generated markdown with collapsible sections renders inline
5. **Act on it** — Copy, save as .md, save as PDF, or print
6. **Browse history** — All past topsheets persist under `~/.config/topsheet/history/`

A standalone CLI is available at `scripts/digest-transcript.sh` for processing without the GUI (requires `ANTHROPIC_API_KEY` env var).

---

## Privacy & Security

- **Local-only processing** — All data stays on your machine
- **No telemetry** — Zero tracking or external data collection
- **Your API keys, your control** — Stored in `~/.config/topsheet/settings.json` with `0600` permissions
- **Electron hardened** — Context isolation on, node integration off, CSP headers enforced, protocol-validated external links, path-traversal prevention on file I/O

See [SECURITY.md](SECURITY.md) for the full security policy.

---

## Configuration

First-time setup:
1. **Open Settings** (gear icon in title bar)
2. **Select a provider** and paste the corresponding API key
3. **Click Test Connection** to verify
4. **Optional**: Adjust temperature, max output tokens, custom prompt addition, font size

API keys are stored per-provider in `~/.config/topsheet/settings.json`.

---

## Documentation

- [Installation](docs/INSTALLATION.md)
- [Quick Start](docs/QUICK_START.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API Reference (IPC)](docs/API.md)
- [Development Guide](docs/DEVELOPMENT.md)
- [Build & Compile](docs/BUILD_COMPILE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [FAQ](docs/FAQ.md)
- [Full Documentation Index](docs/DOCUMENTATION_INDEX.md)

---

## Contributing

Personal portfolio project. Issues and PRs welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

---

## License

MIT — see [LICENSE](LICENSE).

---

## Contact

**J. Michaels** — [jason@speedheathens.com](mailto:jason@speedheathens.com)
GitHub: [@sanchez314c](https://github.com/sanchez314c)

---

**TopSheet** — Because every conversation has value. Extract it.
