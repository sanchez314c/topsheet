# IPC Wire Audit — TopSheet

**Audit Date:** 2026-03-28
**Pipeline Step:** 8 (/repowireaudit)
**Auditor:** Master Control
**Result:** CLEAN — no dead wires, no orphaned handlers. Two type mismatches found and fixed.

---

## Methodology

Full trace of every IPC channel from renderer call site → preload exposure → global.d.ts type declaration → main process handler → return value shape. All 24 channels audited individually.

---

## Channel Matrix

| Channel | Preload | global.d.ts | Handler File | Renderer Usage | Status |
|---|---|---|---|---|---|
| `minimize-window` | `minimizeWindow()` | `Promise<void>` | main.ts:106 | App.tsx:299 | CLEAN |
| `maximize-window` | `maximizeWindow()` | `Promise<void>` | main.ts:110 | App.tsx:305 | CLEAN |
| `close-window` | `closeWindow()` | `Promise<void>` | main.ts:116 | App.tsx:313 | CLEAN |
| `app:getVersion` | `getVersion()` | `Promise<string>` | main.ts:126 | App.tsx:102 | CLEAN |
| `app:getPlatform` | `getPlatform()` | `Promise<string>` | main.ts:130 | — | UNUSED |
| `file:select` | `selectFile()` | `Promise<string \| null>` | fileHandler.ts:7 | App.tsx:120 | CLEAN |
| `file:read` | `readFile(path)` | `Promise<string>` | fileHandler.ts:26 | App.tsx:127 | CLEAN |
| `file:save` | `saveFile(name, content)` | `Promise<string \| null>` | fileHandler.ts:57 | App.tsx:189 | CLEAN |
| `file:exportPdf` | `exportPdf(name, content)` | `Promise<string \| null>` | fileHandler.ts:80 | App.tsx:201 | CLEAN |
| `transcript:process` | `processTranscript(content, filename)` | `Promise<{...}>` | claudeHandler.ts:51 | App.tsx:130 | FIXED |
| `providers:getAll` | `getProviders()` | `Promise<AIProvider[]>` | settingsHandler.ts:98 | Settings.tsx:56 | CLEAN |
| `providers:refreshModels` | `refreshProviderModels(id)` | `Promise<AIModel[]>` | settingsHandler.ts:108 | Settings.tsx:131 | CLEAN |
| `providers:test` | `testProvider(pid, mid)` | `Promise<{success,...}>` | settingsHandler.ts:148 | Settings.tsx:112 | CLEAN |
| `settings:getAll` | `getSettings()` | `Promise<AppSettings>` | settingsHandler.ts:118 | App.tsx:103, Settings.tsx:57 | CLEAN |
| `settings:update` | `updateSettings(partial)` | `Promise<AppSettings>` | settingsHandler.ts:123 | App.tsx:511, Settings.tsx:95 | CLEAN |
| `settings:get` | `getSetting(key)` | `Promise<unknown>` | settingsHandler.ts:129 | — | UNUSED |
| `settings:set` | `setSetting(key, val)` | `Promise<void>` | settingsHandler.ts:136 | — | UNUSED |
| `llm:test` | `testLLM()` | `Promise<{success,...}>` | claudeHandler.ts:103 | — | UNUSED |
| `history:save` | `saveHistory(item)` | `Promise<boolean>` | settingsHandler.ts:170 | App.tsx:149 | CLEAN |
| `history:getAll` | `getHistory()` | `Promise<HistoryItem[]>` | settingsHandler.ts:215 | App.tsx:106 | CLEAN |
| `history:get` | `getHistoryItem(id)` | `Promise<HistoryItem \| null>` | settingsHandler.ts:234 | — | UNUSED |
| `history:delete` | `deleteHistory(id)` | `Promise<boolean>` | settingsHandler.ts:246 | App.tsx:225 | CLEAN |
| `app:print` | `print()` | `Promise<void>` | settingsHandler.ts:259 | App.tsx:179 | CLEAN |
| `app:openExternal` | `openExternal(url)` | `Promise<void>` | main.ts:134 | App.tsx:959 | CLEAN |

---

## Findings

### Dead Wires (preload exposed, no handler)
**None.** Every channel exposed in preload.ts has a registered `ipcMain.handle` in the main process.

### Orphaned Handlers (handler registered, no preload exposure)
**None.** Every `ipcMain.handle` registration corresponds to a channel exposed via `contextBridge`.

### Unused API Surface (exposed + handler, but renderer never calls)
These are not bugs — the API is available for future use or external callers. No action required.
- `app:getPlatform` — exposed and handled, not called by renderer
- `settings:get` — exposed and handled, not called by renderer
- `settings:set` — exposed and handled, not called by renderer
- `llm:test` — exposed and handled, not called by renderer
- `history:get` (getHistoryItem) — exposed and handled, not called by renderer

### Type Mismatches Fixed

#### FIX 1: `processTranscript` return shape — `originalPath` and `processed` fields removed from global.d.ts

**File:** `src/global.d.ts`

**Problem:** The declared return type for `processTranscript` included two fields (`originalPath: string`, `processed: boolean`) that are never read by any renderer code and create a false contract.

- `originalPath` is set to the same value as `filename` in claudeHandler.ts — redundant duplication
- `processed` is always `true` — a meaningless boolean never consumed by the renderer

Having them in the type declaration creates drift risk: if a developer sees these fields in the type, they may expect them to carry distinct semantic meaning. They don't.

**Before:**
```typescript
processTranscript: (content: string, filename: string) => Promise<{
  filename: string
  originalPath: string   // <-- dead field, same value as filename
  processed: boolean     // <-- always true, never read
  topsheet: string
  processedAt: string
  provider: string
  model: string
  tokens: { input: number; output: number }
}>
```

**After:**
```typescript
processTranscript: (content: string, filename: string) => Promise<{
  filename: string
  topsheet: string
  processedAt: string
  provider: string
  model: string
  tokens: { input: number; output: number }
}>
```

---

#### FIX 2: `TranscriptResult` in App.tsx — `provider` and `model` made required

**File:** `src/App.tsx`

**Problem:** `TranscriptResult.provider` and `TranscriptResult.model` were typed as optional (`provider?: string`, `model?: string`), but `processTranscript` always returns them and `HistoryItem` (which also feeds into `TranscriptResult` via `loadFromHistory`) has them as required. The optional typing caused unnecessary null-guard logic and misrepresented the actual data shape.

**Before:**
```typescript
interface TranscriptResult {
  provider?: string
  model?: string
  ...
}
```

**After:**
```typescript
interface TranscriptResult {
  provider: string
  model: string
  ...
}
```

---

### Type Notes (no fix needed, informational)

**Preload local types duplicate global.d.ts declarations:**
`PartialSettings` (preload.ts) duplicates `Partial<AppSettings>` (global.d.ts), and `HistoryPayload` (preload.ts) duplicates `HistoryItem` (global.d.ts). They are currently identical, so no runtime or compile-time issue exists. The preload types exist because the preload runs in a separate context before global.d.ts is available. This is expected Electron architecture.

**`getProviders` return shape omits `envKey` and `baseUrlEnvKey`:**
The actual `AIProvider` objects returned include `envKey` and `baseUrlEnvKey` fields (from SUPPORTED_PROVIDERS), but global.d.ts only declares `id`, `name`, `available`, and `models`. This is intentional — `envKey` is an internal implementation detail that the renderer should never need. The declaration is correct as a minimal contract.

**`refreshProviderModels` return omits `description` from model shape:**
`AIModel` in types.ts includes an optional `description` field. global.d.ts omits it from the `refreshProviderModels` return type. Harmless — the renderer never reads model descriptions. The declared type is a valid subset.

---

## Post-Fix Verification

```
$ npx tsc --noEmit
Exit: 0
```

TypeScript reports zero errors after both fixes.

---

## Summary

- **24 IPC channels** audited
- **0 dead wires** (preload channel with no handler)
- **0 orphaned handlers** (handler with no preload exposure)
- **2 type mismatches** found and fixed
- **5 unused API methods** noted (informational, no action needed)
- **TypeScript: clean** before and after

---

## 2026-04-17 Rerun

**Auditor:** Master Control (GLM-5.1)
**Result:** CLEAN — 0 new issues found. Prior fixes intact. No dead wires, no orphaned calls, no type mismatches.

### Channel Matrix (Re-verified)

| # | Channel | Preload | global.d.ts | Handler | Renderer Caller | Status |
|---|---------|---------|-------------|---------|-----------------|--------|
| 1 | `minimize-window` | L27 `minimizeWindow()` | L23 `Promise<void>` | main.ts:116 | App.tsx:299 | OK |
| 2 | `maximize-window` | L28 `maximizeWindow()` | L24 `Promise<void>` | main.ts:120 | App.tsx:305 | OK |
| 3 | `close-window` | L29 `closeWindow()` | L25 `Promise<void>` | main.ts:126 | App.tsx:313 | OK |
| 4 | `app:getVersion` | L32 `getVersion()` | L28 `Promise<string>` | main.ts:136 | App.tsx:102 | OK |
| 5 | `app:getPlatform` | L33 `getPlatform()` | L29 `Promise<string>` | main.ts:140 | — | UNUSED |
| 6 | `file:select` | L36 `selectFile()` | L32 `Promise<string\|null>` | fileHandler.ts:7 | App.tsx:120 | OK |
| 7 | `file:read` | L37 `readFile(path)` | L33 `Promise<string>` | fileHandler.ts:26 | App.tsx:127 | OK |
| 8 | `file:save` | L38 `saveFile(name, content)` | L34 `Promise<string\|null>` | fileHandler.ts:57 | App.tsx:189 | OK |
| 9 | `file:exportPdf` | L39 `exportPdf(name, content)` | L35 `Promise<string\|null>` | fileHandler.ts:80 | App.tsx:201 | OK |
| 10 | `transcript:process` | L42 `processTranscript(content, filename)` | L38-48 `Promise<{...}>` | claudeHandler.ts:51 | App.tsx:130 | OK |
| 11 | `providers:getAll` | L46 `getProviders()` | L51-61 `Promise<AIProvider[]>` | settingsHandler.ts:98 | Settings.tsx:56 | OK |
| 12 | `providers:refreshModels` | L47 `refreshProviderModels(id)` | L62-67 `Promise<AIModel[]>` | settingsHandler.ts:108 | Settings.tsx:131 | OK |
| 13 | `providers:test` | L49 `testProvider(pid, mid)` | L68-72 `Promise<{success,...}>` | settingsHandler.ts:148 | Settings.tsx:112 | OK |
| 14 | `settings:getAll` | L53 `getSettings()` | L75 `Promise<AppSettings>` | settingsHandler.ts:118 | App.tsx:103, Settings.tsx:57 | OK |
| 15 | `settings:update` | L54 `updateSettings(partial)` | L76 `Promise<AppSettings>` | settingsHandler.ts:123 | App.tsx:511, Settings.tsx:95 | OK |
| 16 | `settings:get` | L55 `getSetting(key)` | L77 `Promise<unknown>` | settingsHandler.ts:129 | — | UNUSED |
| 17 | `settings:set` | L56 `setSetting(key, val)` | L78 `Promise<void>` | settingsHandler.ts:136 | — | UNUSED |
| 18 | `llm:test` | L59 `testLLM()` | L81-87 `Promise<{success,...}>` | claudeHandler.ts:101 | — | UNUSED |
| 19 | `history:save` | L62 `saveHistory(item)` | L90 `Promise<boolean>` | settingsHandler.ts:170 | App.tsx:149 | OK |
| 20 | `history:getAll` | L63 `getHistory()` | L91 `Promise<HistoryItem[]>` | settingsHandler.ts:215 | App.tsx:106 | OK |
| 21 | `history:get` | L64 `getHistoryItem(id)` | L92 `Promise<HistoryItem\|null>` | settingsHandler.ts:234 | — | UNUSED |
| 22 | `history:delete` | L65 `deleteHistory(id)` | L93 `Promise<boolean>` | settingsHandler.ts:247 | App.tsx:225 | OK |
| 23 | `app:print` | L68 `print()` | L96 `Promise<void>` | settingsHandler.ts:261 | App.tsx:179 | OK |
| 24 | `app:openExternal` | L71 `openExternal(url)` | L99 `Promise<void>` | main.ts:144 | App.tsx:960 | OK |

### Type Cross-Check

All parameter and return types verified across all 4 layers:
- `preload.ts` local types (`PartialSettings`, `HistoryPayload`) structurally match `global.d.ts` types (`Partial<AppSettings>`, `HistoryItem`)
- `processTranscript` return shape matches between global.d.ts, claudeHandler.ts, and App.tsx `TranscriptResult` interface
- `TranscriptResult.provider` and `TranscriptResult.model` are required (non-optional) — consistent across all layers
- No mismatches found

### Findings

- **Dead wires** (preload channel with no handler): 0
- **Orphaned handlers** (handler with no preload exposure): 0
- **Orphaned calls** (renderer calling unregistered channel): 0
- **Type mismatches**: 0
- **Unused API surface** (5 channels — same as 2026-03-28, no change):
  - `app:getPlatform` — exposed and handled, not called by renderer
  - `settings:get` — exposed and handled, not called by renderer
  - `settings:set` — exposed and handled, not called by renderer
  - `llm:test` — exposed and handled, not called by renderer (note: `providers:test` is the used variant)
  - `history:get` (getHistoryItem) — exposed and handled, not called by renderer

### Fixes Applied

None required. All prior fixes from 2026-03-28 are intact.

### Summary

- **24 IPC channels** audited
- **0 dead wires** — every preload channel has a handler
- **0 orphaned calls** — every renderer call has a matching preload + handler
- **0 type mismatches** — all parameter/return types consistent across layers
- **5 unused API methods** — informational only, no action needed
- **0 fixes applied**
