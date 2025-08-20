# TODO

Known issues, planned work, and tech debt.

---

## Critical Security (Fix Before Public Distribution)

- [ ] **C-01**: Google API key exposed in URL query parameter (`llmService.ts:176`) — move to `x-goog-api-key` header. Same issue in `providerService.ts:67`.
- [ ] **C-02**: Path traversal in `file:read` IPC handler (`fileHandler.ts:24`) — validate file extension before reading
- [ ] **C-03**: Path traversal in history ID params (`settingsHandler.ts:159,171`) — sanitize ID before constructing file path
- [ ] **C-04**: Unvalidated settings key injection (`settingsHandler.ts:107`) — whitelist allowed settings keys

## High Priority

- [ ] **H-02**: No timeout on LLM API calls — add `AbortController` with 120s timeout to all `fetch()` calls in `llmService.ts`
- [ ] **H-05**: No content size limit before API submission (`claudeHandler.ts`) — reject transcripts over ~500KB
- [ ] **H-06**: `process.env.HOME` fallback breaks on Windows (`settingsHandler.ts:8`) — replace with `os.homedir()`
- [ ] **H-07**: `.env.example` only documents 1 of 8 provider API keys — add all 8 providers plus their `*_BASE_URL` variants
- [ ] **H-08**: No React error boundary — add `<ErrorBoundary>` wrapper in `src/main.tsx` to prevent blank screen on render errors

## Medium Priority

- [ ] **M-01**: Massive code duplication in `llmService.ts` — 7 identical OpenAI-compatible provider functions should be one shared `callOpenAICompatible()` function
- [ ] **M-03**: Sequential provider loading in `getAvailableProviders()` — switch to `Promise.allSettled()` for parallel fetching
- [ ] **M-04/M-12**: PDF export renders raw markdown — integrate `marked` or `remark/rehype` pipeline to produce formatted HTML before PDF generation
- [ ] **M-10**: Duplicate `loadSettings()` in `claudeHandler.ts` — import from `settingsHandler.ts` instead
- [ ] **M-11**: History loading reads all files sequentially — switch to parallel reads with `Promise.all()`

## Low Priority / Nice to Have

- [ ] **L-05**: Replace `public/vite.svg` favicon with TopSheet icon in `index.html`
- [ ] **L-07**: Add `.bat` to `.gitattributes` to enforce CRLF line endings on Windows batch files
- [ ] **L-11**: Fix homepage URL in `package.json` (currently has spurious `/topsheet` suffix)
- [ ] **L-12**: Remove `better-sqlite3`, `zustand`, `react-router-dom`, `react-flow-renderer`, `recharts` from `package.json` if not being implemented soon (they add 50MB+ to the install)
- [ ] Replace `console.log/error` with structured logging (`electron-log`)
- [ ] Add keyboard shortcuts (at minimum: `Ctrl+O` open file, `Ctrl+S` save)
- [ ] ARIA attributes for screen reader accessibility

## Planned Features

- [ ] Transcript library view (Phase 2)
- [ ] Cross-conversation pattern recognition (Phase 2)
- [ ] Timeline visualization (Phase 2)
- [ ] Knowledge graph with React Flow (Phase 3)
- [ ] Business opportunity synthesis (Phase 3)
- [ ] SQLite storage backend (replaces JSON file history)
- [ ] Auto-updater (electron-updater)
- [ ] Batch transcript processing queue

## Test Coverage

- [ ] Unit tests for `llmService.callLLM()` with mocked fetch
- [ ] Integration tests for settings read/write cycle
- [ ] Integration tests for history CRUD
- [ ] E2E test for transcript upload and topsheet display
- [ ] Test that all 8 providers fall back to static model list on API failure

## Documentation

- [ ] Add API cost estimates to FAQ (per-model ballpark token costs)
- [ ] Document the `customPromptAddition` field with example prompt patterns
- [ ] Add screenshots to README
