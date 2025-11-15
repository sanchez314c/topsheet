# Changelog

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
