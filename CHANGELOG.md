# Changelog

## [Unreleased] - 2026-12-12 — Global zoom attach (web-contents-created)

### Zoom hardening (electron/zoomShortcuts.ts, electron/main.ts)
- `attachZoomShortcuts` on only the main window's webContents fails once content lives in BrowserViews/webviews: keys go to the focused surface and never reach the handler. New `registerZoomShortcuts` attaches via `app.on('web-contents-created')` for every `window`/`browserView`/`webview` contents, so zoom works on whatever surface has focus (the app uses no BrowserViews/webviews today — this future-proofs them)
- main.ts registers once at module scope (before app ready) instead of per-window inside createWindow; zoom persistence and restore-before-show unchanged
- tests/zoomShortcuts.test.ts extended: 3 new tests for registerZoomShortcuts (attaches to all three zoomable types and zooms+persists; ignores backgroundPage/serviceWorker/remote; each surface keeps its own zoom level) — suite 119/119

## [Unreleased] - 2026-12-12 — Key-code zoom shortcuts

### Zoom (electron/zoomShortcuts.ts, new)
- Ctrl+= / Ctrl+- / Ctrl+0 zoom handling extracted from main.ts into `nextZoomLevel` + `attachZoomShortcuts`, ported from META Mover's ZoomShortcuts: key-code based (`-`/`_`/`Subtract` out, `=`/`+`/`Add` in) so Linux layouts that report Ctrl+- differently still zoom out; Cmd on macOS, Ctrl elsewhere
- Zoom persistence to settings.json and restore-before-show behavior unchanged (bounds still -3…+5, step 0.5)
- New: tests/zoomShortcuts.test.ts (8 tests; suite 116/116)

## [Unreleased] - 2026-12-12 — Window fix (compositor/app chrome) + Electron 45

### Window chrome (src/shared/windowChrome.ts, new)
- Detect who draws the frameless window's edge: Hyprland (HYPRLAND_INSTANCE_SIGNATURE or XDG_CURRENT_DESKTOP) = 'compositor' (no CSS margin/shadow — the window IS the panel); every other desktop = 'app' (renderer-drawn rounded shadow)
- Detection runs in main; chrome passed to the bundled preload via webPreferences.additionalArguments (`--topsheet-window-chrome=...`), exposed on window.electronAPI
- App chrome: body padding/shadow margin 20px → 40px (never clips square), body::before radius 36px → var(--radius-xl) (20px, matches the panel), softer 3-layer shadow (max extent 38px < 40px margin)
- Hyprland: `html.compositor-chrome` removes margin + ::before (compositor owns edge and shadow)

### App-drawn resize (src/shared/windowResize.ts + src/components/ResizeHandles.tsx, new)
- Linux/Windows app chrome: system resize off (resizable:false), grab strips on all 4 edges + 4 corners at the visible panel edge with correct cursors, min 900x600 enforced
- New IPC `window:get-bounds` / `window:set-bounds` with sanitizeBounds validation and min-size clamp
- Non-Hyprland Linux starts through XWayland (`ozone-platform=x11` before app ready) so left/top resize can move the window

### Hyprland window controls (electron/hyprlandWindowControls.ts, new)
- Minimize/maximize buttons now send the desktop's own commands addressed to this app's window (matched by pid): Omarchy minimize script → special-workspace fallback; Lua `hl.dsp.window.fullscreen` toggle → classic dispatcher fallback; Electron minimize()/maximize() still used elsewhere/on failure

### Electron upgrade
- electron 28.3.3 → 45.7.0 (Chromium 156: fixes window shrinking on monitors scaled below 1.0; no scale workaround added)

### Tests
- New: tests/windowChrome.test.ts, tests/windowResize.test.ts, tests/hyprlandWindowControls.test.ts (18 tests; suite 108/108)
- tsconfig: removed root→node project reference (shared src/shared modules are now included by tsconfig.node.json; plain `tsc` no longer trips TS6305). Node-project tsc still fails on 17 pre-existing errors in electron/ipc/providers/types.ts (present at HEAD)

## [2.3.0] - 2026-04-21 — Universal Provider Stack v2.0.0-lite + AI Modal

### UI refresh
- Title bar: "TopSheet" → "Top Sheet", "Chat Intelligence Platform" → "Universal Insights Extractor"
- Primary page copy rewritten for format-agnostic positioning (Transform Conversations → Extract Intelligence from Anything; Upload & Process → Import Anything; Track Patterns → Spot Patterns; Find Opportunities → Extract Action Items)
- Stats labels: Transcripts Processed → Documents Processed; Opportunities Found → Insights Extracted
- Split view header: Original Transcript → Original Document, TopSheet → Analysis
- About modal: TopSheet → Top Sheet, new description reflecting universal file support
- New screenshot captured in `resources/screenshots/main-app-window.png`

### Import file types (electron/ipc/fileHandler.ts)
- Expanded import filters beyond `.txt`/`.md` to include: `.json`, `.jsonl`, `.csv`, `.xml`, `.yaml`, `.yml`, `.html`, `.htm`, `.log`
- Grouped filters shown in file dialog: Text & Markdown | JSON & JSONL | Data Files | Web & Logs | All Files

### Universal API Provider Stack v2.0.0-lite (/apistack-lite)
- **AI Modal** (`src/components/ai/`) — standalone 2-tab modal (Providers + About), triggered by new brain icon in title bar (between Info and Settings)
  - Tab 1 Providers: all 17 providers alphabetical, per-card Enable/disable status, API key/OAuth Token input (mask + show/hide + clear), Base URL editor, connection status dot, model count, Test Model dropdown + Test button with wall-clock latency (`✓ 342ms`) and error classification (`✗ 401 Auth`, `✗ Offline`, `✗ Timeout`, `✗ Rate`, `✗ Server`). Per-card 2s cooldown, 10s result TTL. "Test All" parallel fanout button at top
  - Tab 2 About: spec version, provider/model counts, env var count, settings path, token cache location, Refresh Model Cache / Re-scan Env Vars / Export Settings / Import Settings action buttons
  - Default Provider + Default Model dropdowns at top of Tab 1 (Z.ai / glm-4.7 default, persisted to `settings.json`)
- **Streaming parsers** (electron/ipc/providers/llmService.ts) — `parseSSEStream` handles both OpenAI-compat (`choices[0].delta.content`) and Anthropic (`content_block_delta` → `delta.text`); `parseNDJSONStream` for Ollama. New `callLLMStream` async generator for future streaming UI
- **Test probe** — `testProvider(providerId, modelId)` in llmService.ts: minimal `{role:'user', content:'ping'}` request, `max_tokens:5`, 15s AbortController timeout, `performance.now()` wall-clock, classified errors (auth/rate/server/timeout/offline/unknown)
- **Per-provider request body construction** (`buildChatBody`): OpenAI modern uses `max_completion_tokens`, Ollama puts params in `options:{}` with `num_predict`, HuggingFace uses `max_new_tokens`, Anthropic caps temperature at 1.0 and puts system as top-level field
- **New IPC endpoints** (electron/ipc/aiModalHandler.ts): `ai:probe`, `ai:diagnostics`, `ai:refreshModelCache`, `ai:rescanEnv`, `ai:exportSettings`, `ai:importSettings`. Export strips `apiKeys` to protect secrets
- **Settings migration**: removed embedded provider/model/temperature/maxTokens/API keys panel from `src/components/settings/Settings.tsx`. Settings modal now only contains Custom Prompt Addition + pointer to AI Modal. All AI config lives in the new standalone modal per spec
- **Type definitions** (src/global.d.ts): added `TestResult`, `AIModalDiagnostics`, `NormalizedModel.supportedParams`, `ProviderShape`, and new AI Modal IPC method signatures

### Notes
- LITE variant: no Parameters tab, no `params-registry.json`, no `prepareRequestParams()` strip/translate layer. App uses fixed defaults (`temperature: 0.7`, `max_tokens: 16000`) consistent with chat-focused use case. Upgrade path to full `/apistack` adds param tuning without breaking public API

## [2.2.0] - 2026-04-18 — Universal Provider Stack + Window Shell Fixes

### Universal API Provider Stack (/apistack)
- Expanded from 8 to 17 providers: Anthropic (API), Claude Max, DeepSeek, Groq, HuggingFace, META, Mistral, Moonshot, NVIDIA NIM, Ollama (Local), OpenAI, OpenRouter, Perplexity, Pi.ai, Together.AI, xAI, Z.ai
- Claude Max OAuth subscription support (BetterClaw method): resolves token from `CLAUDE_CODE_OAUTH_TOKEN` env > in-memory cache > `~/.claude/.credentials.json`, sends `Authorization: Bearer` + `anthropic-beta: oauth-2025-04-20` + `?beta=true`
- Removed Google (Gemini) — not in spec v1.2.0
- Removed `@anthropic-ai/sdk` dep (main bundle 504KB → 28.59KB)
- Unified `callOpenAICompatible` handler for 14 providers; dedicated handlers for Anthropic-like (/v1/messages) and Ollama (/api/chat, NDJSON)
- Settings: per-provider API key + Base URL overrides stored in `~/.config/topsheet/settings.json` under `apiKeys` + `baseUrls` maps
- New IPC channels: `providers:setKey`, `providers:setBaseUrl`
- Key resolution order: in-app settings override > env var > empty
- Settings UI: collapsible "API Keys & Base URLs" section with 17 provider cards (status indicator, masked key input with show/hide, save/clear, base URL editor)

### Window shell
- Default window size: 1200×812 → 1200×843 (match user preference)
- Drop shadow: list-forge `body::before` pseudo pattern (`inset: 20px`, `border-radius: 36px`, triple box-shadow) replacing broken container shadow approach
- Removed `disable-gpu-compositing` flag (was causing alpha compositing regressions per Electron issue #16808)
- Body padding bumped 16px → 20px to match shadow inset

### Zoom shortcuts
- `Ctrl+=` / `Ctrl++` zoom in (cap at +5)
- `Ctrl+-` zoom out (floor at -3)
- `Ctrl+0` reset
- Implemented via `webContents.before-input-event` (not `globalShortcut` — scoped to app window only)
- Persists `zoomLevel` to `~/.config/topsheet/settings.json`, restored on `ready-to-show`

### Tests
- 85 → 90 tests (providerService: added tests for 17-provider count, Claude Max config, Ollama config, resolveApiKey; llmService: added Anthropic API + Claude Max OAuth header verification, Ollama `/api/chat` test)

---

## [2.1.2] - 2026-04-17 — Repopipeline Rerun 3

### Security (2 HIGH, 3 MEDIUM)
- H1-R2: Sanitized PDF export + file save error messages (removed raw `Error.message` leak to renderer)
- H2-R2: Upgraded `electron-builder` 24.9.1 → 26.8.1 (resolves 6 HIGH CVEs in transitive `tar@4`)
- M1-R2: Added runtime `typeof` guards to `history:get` and `history:delete` IPC handlers (reject non-string `id`)
- M2-R2: Added `will-navigate` guard on BrowserWindow (blocks renderer navigation outside app origin)
- M3-R2: Added diagnostic `console.warn` for rejected URLs in `app:openExternal`

### Deferred (breaking upgrades, tracked for future)
- L1-R2: `electron@28` has 17 CVEs (3 HIGH) — requires major upgrade to v41 (breaking)
- L2-R2: `esbuild@0.24.2` via `vite@5` — requires `vite@8` (breaking, dev-only)

### Dead code removal
- Removed `ProviderConfig` interface (exported but never imported)
- Removed 5 unused devDependencies: `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `concurrently`, `wait-on`
- Removed phantom vite externals: `better-sqlite3`, `electron-store` (never imported)

### UI / Design system
- Replaced inline `onMouseEnter`/`onMouseLeave` style mutations on history items with `.history-item` + `.history-delete-btn` CSS classes
- Added `@keyframes slideUp` + `.animate-slide-up` + `.modal-dialog.animated` + `.about-modal.animated` for Settings + About modal entrance animations

### Docs
- README.md: rewrote project structure (removed phantom `utils/pages/hooks/services/assets` dirs), fixed hardcoded Mac install path, corrected v1.0 feature checkmarks (all complete), updated contact email
- CLAUDE.md: refreshed Source Structure table, corrected Data Flow (file dialog not drag-drop), removed phantom `@types/better-sqlite3` note, fixed digest-transcript.sh path
- docs/PRD.md: refreshed X-Ray section with accurate file inventory + LOC, updated Current State Assessment
- .env.example: removed phantom `DB_PATH` section, corrected `DEV_SERVER_PORT` to 55391, added all 8 provider API key placeholders with console URLs

### Gates
- tsc --noEmit: 0 errors
- npm run build: clean (preload 1.45KB, main 504KB)
- npm test: 6 files, 85/85 tests pass in ~1s

---

## [2.1.1] - 2026-04-10 — Repopipeline Rerun

### Testing
- Added 85 tests across 6 test suites (vitest)
- llmService: 12 tests covering all 8 providers, error sanitization, response parsing
- settingsHandler: 27 tests covering validation, history, provider testing, input sanitization
- claudeHandler: 10 tests covering transcript processing, input validation, size limits
- fileHandler: 14 tests covering path traversal prevention, dialog flow, PDF export
- providerService: 14 tests covering provider detection, model fetching, fallbacks
- App logic: 8 tests covering markdown section parser and interface validation
- Coverage: 80%+ functions, 77% statements, 79% lines, 70% branches
- Test dependencies: vitest, @testing-library/react, @testing-library/jest-dom, jsdom, @vitest/coverage-v8

### Infrastructure
- Initialized git repository with initial commit
- Added vitest.config.ts with coverage thresholds
- Added test scripts to package.json (test, test:watch, test:coverage)

---


### Security (5 HIGH fixes)
- Sanitized all 7 LLM provider API error responses to prevent billing/quota data leaks
- Fixed PDF export BrowserWindow memory leak on error path (pdfWindow.destroy in finally)
- Prevented file path exposure in file:read error messages
- Added input validation on settings:update and settings:set IPC handlers (SETTINGS_VALIDATORS)
- Added regex validation on providerId and modelId in providers:test handler

### Security (7 MEDIUM fixes)
- Added size limits to history:save (10MB/1MB) with strict field serialization
- Added type narrowing and 10MB size guard to transcript:process
- Added type check and URL length limit to app:openExternal
- Hardened CSP: added form-action, worker-src, frame-ancestors directives
- Replaced all any types in preload.ts with typed interfaces (PartialSettings, HistoryPayload)
- Fully typed llmService.ts message arrays (ChatMessage[], GeminiMessage[]) with response interfaces
- Typed providerService.ts callbacks with RawModelEntry interface and null guards

### Fixed
- Removed 2 backdrop-filter CSS declarations (broken on Linux Electron)
- Fixed hardcoded font size on CTA button, now uses var(--font-size-md)
- Fixed missing type="button" on about-modal-close button
- Fixed parseInt() calls missing radix parameter (App.tsx, Settings.tsx)
- Fixed processTranscript return type contract (removed dead originalPath/processed fields)
- Fixed over-optional provider/model in TranscriptResult interface
- Removed surplus return fields from claudeHandler.ts handler
- Updated favicon from Vite default to app icon

### Removed (Dead Code)
- Removed 5 placeholder IPC handlers (storage:getTranscripts, storage:getTranscript, storage:deleteTranscript, analysis:patterns, analysis:opportunities) with no backend
- Removed unused UploadZone.tsx component (app uses native file dialog)
- Removed phantom @types/better-sqlite3 devDependency
- Cleaned 16 stale backup files

### Documentation
- Fixed CLAUDE.md: removed 7 phantom dependencies, corrected storage/stack references
- Updated DOCUMENTATION_INDEX.md stack header, added 2 missing entries
- Enhanced PRD with technical X-ray (file inventory, architecture, state assessment)
- Generated WIRE_AUDIT.md (24 IPC channels traced, all clean)
- Updated AUDIT_REPORT.md with full findings

### Infrastructure
- Fixed .nvmrc (24 -> 20, matching README and CI matrix)
- Added engines and keywords fields to package.json
- Updated VERSION_MAP.md

---

## [2.0.1] - 2026-03-14 — Neo-Noir Glass Monitor Full Restyle Corrections

### Changed
- **Title bar**: Restructured to canonical two-group layout — flat About (ⓘ) + Settings (⚙) icons (`gap: 2px`, `margin-right: 10px`) separated from circular 28px window controls (`gap: 6px`)
- **Title bar name**: Changed from gradient clip text to solid `var(--accent-teal)` per spec
- **Window controls**: Upgraded from 24px to 28px diameter per canonical spec
- **Scrollbars**: Changed from always-visible to invisible-at-rest / visible-on-hover (transparent thumb by default, appears on parent `:hover`)
- **Status bar**: Added mandatory footer — left shows status dot + status text + pipe + transcript count + history count; right shows `vX.X.X` in teal only
- **About modal close button**: Hover now correctly transitions to red (`var(--error)`) per spec
- **About modal icon**: Changed from teal gradient placeholder div to actual app icon (`icon-titlebar.png`, 64px, rounded 12px)
- **About modal GitHub badge**: Changed from teal-dim border style to solid teal gradient background per spec, added GitHub SVG octicon icon

---

## [1.0.1] - 2026-03-14 — Forensic Security & Code Quality Audit

### Security
- **CRITICAL**: Fixed path traversal in `file:read` IPC handler — added null byte, `..` segment, and `path.resolve()` normalization checks
- **CRITICAL**: Fixed path traversal in `history:save`, `history:get`, `history:delete` — history item `id` is now sanitized to `[a-zA-Z0-9_-]` before use as filename
- **CRITICAL**: Removed hardcoded sudo password from `run-source-linux.sh`
- **HIGH**: Removed unused `react-router-dom` dependency (XSS via open redirects — GHSA-2w69-qvjg-hvjx)
- Added Content-Security-Policy meta tag to `index.html`
- Patched `axios`, `esbuild`/`vite`, `ajv` vulnerabilities via `npm audit fix`

### Fixed
- Removed duplicate `loadSettings()` function in `claudeHandler.ts` that diverged from canonical settings implementation (missing `customPromptAddition`, different default path logic)
- Replaced dead `try/catch` in `fetchAnthropicModels` with direct synchronous return
- Removed duplicate `Window` interface declaration in `preload.ts` that conflicted with `global.d.ts`
- Added missing `openExternal` method signature to `ElectronAPI` interface in `global.d.ts`
- Fixed missing `type="button"` on UploadZone clear button
- Removed unused `platform` state variable and `useCallback` import from `App.tsx`

### Removed (Unused Dependencies)
- `better-sqlite3` — unused, fails to compile on Node 24
- `date-fns` — unused
- `framer-motion` — unused
- `react-flow-renderer` — unused (deprecated, replaced by reactflow)
- `react-router-dom` — unused and HIGH severity CVE
- `recharts` — unused
- `zustand` — unused
- `electron-store` — unused

### Dependency Audit
- Reduced vulnerabilities from 24 to 14 (all remaining are build/dev tooling only)
- Removed 8 unused runtime dependencies

---

## [Unreleased] - 2026-02-13 — Repository Audit & Standardization

### Added
- **DEPENDENCY_AUDIT.md**: Comprehensive dependency version analysis
  - Identified critical outdated packages (@anthropic-ai/sdk, electron, better-sqlite3)
  - Phased upgrade roadmap with migration steps
  - Testing checklist for safe upgrades
- **.env.example**: Environment variable template with all required keys
- **CONTRIBUTING.md**: Complete contribution guidelines
  - Development setup instructions
  - Code style and architecture guidelines
  - Commit message conventions
  - PR workflow and testing requirements
- **SECURITY.md**: Security policy and vulnerability reporting
  - Supported versions table
  - Responsible disclosure process
  - Security best practices for users and developers
  - Current security audit status
- **.github/workflows/build.yml**: CI/CD pipeline for automated builds
  - Multi-platform builds (macOS, Windows, Linux)
  - Node.js 20.x and 22.x testing matrix
  - Type checking and linting
  - Build artifact uploads

### Changed
- **LICENSE**: Added "Jason" as copyright holder (was anonymous)
- **.gitignore**: Enhanced with comprehensive patterns
  - Electron-specific build artifacts
  - Platform-specific OS files (macOS, Windows, Linux)
  - SQLite database files (.db, .db-shm, .db-wal)
  - IDE configurations (.vscode, .idea)
  - Sensitive files (*.key, *.pem, credentials/)
  - Cache directories and temporary files

### Status
- Repository health: 🟡 **YELLOW** (outdated dependencies)
- Documentation: ✅ **COMPLETE**
- CI/CD: ✅ **CONFIGURED**
- Security: 🟡 **MEDIUM RISK** (see DEPENDENCY_AUDIT.md)

## [2.0.0] - 2026-02-08 14:23 UTC — Dark Neo Glass Restyle

### Changed
- **Complete UI Restyle**: Dark Neo Glass theme applied across all components
  - Frameless transparent Electron window with floating glass panel effect
  - 16px body padding creates desktop wallpaper visibility gap (the "float")
  - Complete CSS design token system with 50+ custom properties (:root variables)
  - Gradient backgrounds on all cards (no solid colors)
  - Layered shadow system (2-5 shadows per elevated element)
  - Inner highlight ::before pseudo-elements on all glass cards
  - Hover escalation with translateY(-2px) + shadow depth increase
  - Ambient radial-gradient mesh on feature/hero cards (teal, purple, cyan orbs)
  - Teal (#14b8a6) primary accent replacing blue (#3b82f6)
  - Inter font stack with -webkit-font-smoothing: antialiased
  - Themed scrollbars (6px, dark thumb, transparent track)
  - Themed input focus states (teal border + glow shadow)
  - Custom range slider styling with teal accent
  - Print-safe styles with proper overrides
- **Electron Configuration** (`electron/main.ts`):
  - Added `frame: false` — zero OS window chrome
  - Added `transparent: true` — alpha channel enabled
  - Added `hasShadow: false` — CSS handles all depth shadows
  - Added `backgroundColor: '#00000000'` — fully transparent
  - Added `roundedCorners: true`
  - macOS-only `titleBarStyle: 'hiddenInset'` (not set on Linux/Windows)
  - 300ms show delay on Linux for transparent visual initialization
  - Window IPC handlers: minimize-window, maximize-window, close-window
- **Window Controls** (`src/App.tsx`):
  - Custom minimize/maximize/close buttons (z-index: 200)
  - Drag handle for window movement (z-index: 50)
  - Proper z-index layering: drag > content, controls > drag
  - Only interactive leaf elements in no-drag list (buttons, inputs, links)
  - 56px content top padding below window controls
- **Preload** (`electron/preload.ts`):
  - Added minimizeWindow, maximizeWindow, closeWindow IPC methods
- **Type Definitions** (`src/global.d.ts`):
  - Added window control method types to ElectronAPI interface
- **Settings Modal** (`src/components/settings/Settings.tsx`):
  - Restyled with modal-backdrop + modal-dialog glass system
  - All inputs use theme variables, teal focus states
  - Glass panel buttons with proper hover escalation
- **UploadZone** (`src/components/transcript/UploadZone.tsx`):
  - Glass card hero treatment with ambient gradient mesh
  - Dashed border with teal accent on drag state
  - Theme variable colors throughout
- **Tailwind Config** (`tailwind.config.js`):
  - Extended with Neo Glass color palette (neo.*, accent.*)
  - Updated font stack to Inter primary
- **Removed**: Light/dark theme toggle (Neo Glass is dark-only)
- **Removed**: All hardcoded Tailwind slate/blue/purple color classes

## [1.0.1] - 2026-02-08

### Changed
- **Port Configuration**: Migrated from default port 5173 to custom port allocation
  - DEV_SERVER_PORT: 54254
  - ELECTRON_DEBUG_PORT: 55245
  - ELECTRON_INSPECT_PORT: 55465
- **Chromium Flags**: Enhanced Linux platform flags in electron/main.ts
  - Added `enable-transparent-visuals` for proper transparency support
  - Added `disable-gpu-compositing` for improved GPU compatibility
  - Retained existing `no-sandbox` and `disable-gpu-sandbox` flags
- **Launch Scripts**: Complete rewrite of run-source-*.sh/bat scripts
  - Added comprehensive port management and zombie process cleanup
  - Added dependency verification and automatic npm install
  - Added colored output and status reporting
  - Linux: Integrated sandbox fix with Master Control credentials
  - macOS: Enhanced process management and port checking
  - Windows: Added netstat-based port cleanup

### Fixed
- Electron sandbox issues on Linux systems without unprivileged user namespaces
- Port conflicts with other development services
- Zombie Electron and Vite processes persisting after crashes

## [0.0.1] - 2025-10

### Added
- Initial Electron + Vite + React application
- Transcript file upload and processing
- AI-powered transcript analysis using LLM providers
- Multiple LLM provider support (Claude, etc.)
- Transcript digest generation
- Tailwind CSS styling
- Cross-platform build script (macOS/Linux/Windows)
