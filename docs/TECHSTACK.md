# Tech Stack

Full technology stack for TopSheet v1.0.0.

---

## Core Framework

| Technology | Version | Role |
|-----------|---------|------|
| Electron | 28.3.3 | Desktop app framework |
| Node.js | 20.x+ | Main process runtime |
| React | 18.2.0 | UI framework (renderer) |
| TypeScript | 5.3.3 | Type system for both processes |
| Vite | 5.0.10 | Build tool and dev server |

---

## UI

| Package | Version | Role |
|---------|---------|------|
| Tailwind CSS | 3.4.0 | Utility-first CSS |
| `@tailwindcss/typography` | 0.5.19 | Prose styling for markdown output |
| Lucide React | 0.303.0 | Icon set |
| Framer Motion | 10.16.16 | Animations (installed, not yet used in UI) |
| React Markdown | 10.1.0 | Renders topsheet markdown output |
| remark-gfm | 4.0.1 | GitHub Flavored Markdown plugin |

Custom CSS in `src/styles/globals.css` implements the "Dark Neo Glass" design system with 140+ CSS custom properties. No `backdrop-filter` glass effect — transparency is achieved via RGBA values for cross-platform compatibility.

---

## LLM Integration

| Package | Version | Role |
|---------|---------|------|
| `@anthropic-ai/sdk` | 0.12.0 | Anthropic Claude API SDK |
| Native `fetch` | Built-in | API calls for all other providers |

Eight providers are supported via direct REST API calls:
- Z.ai (GLM) — default
- Anthropic (Claude)
- OpenAI (GPT)
- Google (Gemini)
- Groq
- Mistral
- xAI (Grok)
- DeepSeek

---

## Electron Main Process

| Package | Version | Role |
|---------|---------|------|
| `electron-squirrel-startup` | 1.0.1 | Windows installer shortcut handler |
| `electron-store` | 8.1.0 | Encrypted settings (installed, using plain JSON instead) |
| `better-sqlite3` | 9.2.2 | SQLite database (installed, not yet used) |

---

## Data

| Technology | Role |
|-----------|------|
| JSON files | Settings and history storage (`~/.config/topsheet/`) |
| SQLite (planned) | `better-sqlite3` is installed but not integrated |

---

## Date Handling

| Package | Version | Role |
|---------|---------|------|
| date-fns | 3.0.6 | Date formatting utilities (installed) |

---

## State Management

| Technology | Role |
|-----------|------|
| React `useState` | All app state (no external state library used) |
| Zustand | Installed (`4.4.7`) but not imported anywhere |
| React Router DOM | Installed (`6.21.0`) but not used — app is single-page |

---

## Charts and Visualization (Planned)

| Package | Version | Status |
|---------|---------|--------|
| Recharts | 2.10.3 | Installed, not used |
| React Flow Renderer | 10.3.17 | Installed, not used |

These are in `package.json` for planned Phase 2/3 features (timeline visualization, knowledge graphs).

---

## Build Tools

| Tool | Version | Role |
|------|---------|------|
| Vite | 5.0.10 | Bundler and dev server |
| vite-plugin-electron | 0.28.1 | Electron main process compilation |
| vite-plugin-electron-renderer | 0.14.5 | Renderer process with Node.js compat |
| electron-builder | 24.9.1 | Cross-platform packaging |
| TypeScript | 5.3.3 | Compiler |
| PostCSS | 8.4.33 | CSS processing |
| Autoprefixer | 10.4.16 | CSS vendor prefixes |
| Concurrently | 8.2.2 | Run multiple processes in dev |
| Wait-on | 7.2.0 | Wait for ports in dev scripts |

---

## CI/CD

| Tool | Role |
|------|------|
| GitHub Actions | Automated builds on push/PR |
| Node.js 20.x and 22.x matrix | Cross-version testing |
| Ubuntu, macOS, Windows runners | Cross-platform build matrix |

---

## Development Tools

| Tool | Role |
|------|------|
| EditorConfig | Consistent editor settings |
| `.gitattributes` | Line ending normalization |
| Serena MCP (`.serena/project.yml`) | TypeScript language server integration |
