# TopSheet Audit Report

**Date:** 2026-03-28
**Auditor:** Master Control (Step 5 — Forensic Code Quality & Security Audit)
**Stack:** Electron 28 + React 18 + TypeScript 5 + Vite 5 + Tailwind CSS 3

---

## Summary

| Severity | Found | Fixed | Deferred |
|----------|-------|-------|----------|
| CRITICAL  | 0     | —     | —        |
| HIGH      | 5     | 5     | 0        |
| MEDIUM    | 7     | 7     | 0        |
| LOW       | 4     | —     | 4        |

All HIGH and MEDIUM findings are fixed. LOW findings are logged below.

---

## HIGH Findings — All Fixed

### H1 — Raw API Error Bodies Leaked to Renderer
**File:** `electron/ipc/providers/llmService.ts`
**Severity:** HIGH
**Issue:** All 7 provider call functions (callZai, callOpenAI, callGoogle, callGroq, callMistral, callXAI, callDeepSeek) used `await response.text()` and embedded the raw body in thrown errors. Raw API error responses can contain internal service details, request IDs, billing hints, or (in misconfigured responses) fragments of auth headers.
**Fix:** Replaced with `sanitizeApiError(providerName, response.status)` which maps HTTP status codes to safe, generic messages. Added a `sanitizeApiError()` utility at the top of the file.

### H2 — PDF Export Window Not Closed on Error (Memory Leak)
**File:** `electron/ipc/fileHandler.ts`
**Severity:** HIGH
**Issue:** `file:exportPdf` handler created a `BrowserWindow` for PDF rendering. `pdfWindow.close()` was only called on the success path. Any exception after `new BrowserWindow(...)` left the window alive in the background — a `BrowserWindow` leak that accumulates on repeated failed exports.
**Fix:** Wrapped the entire PDF generation body in a `try/finally` block. The `finally` block calls `pdfWindow.destroy()` (not `close()`) unconditionally after checking `!pdfWindow.isDestroyed()`. Also added `sandbox: true` to the PDF window's `webPreferences`.

### H3 — `file:read` Error Message Leaks Resolved File Path
**File:** `electron/ipc/fileHandler.ts`
**Severity:** HIGH
**Issue:** The catch block did `throw new Error(\`Failed to read file: ${(error as Error).message}\`)`. OS-level `ENOENT` and `EACCES` messages include the full resolved filesystem path, which would propagate to the renderer and be displayed to the user.
**Fix:** The catch block now re-throws `'Invalid file path'` for validation errors and `'Failed to read file'` (no path, no OS detail) for all other errors. Internal error still logged to `console.error` for debugging.

### H4 — `settings:update` and `settings:set` Accept Arbitrary Unvalidated Input
**File:** `electron/ipc/settingsHandler.ts`
**Severity:** HIGH
**Issue:** Both IPC handlers accepted `Partial<Settings>` typed at the TypeScript level but IPC payloads are not type-checked at runtime. A malicious renderer could write arbitrary keys or values to the settings JSON file on disk.
**Fix:** Added a `SETTINGS_VALIDATORS` map defining allowed keys and validators for each. Added `validateSettingsPartial()` function that strips unknown keys and validates each known key against its rule. Both handlers now call `validateSettingsPartial()` before `saveSettings()`.

### H5 — `providers:test` Passes Unvalidated IPC Strings Directly to `callLLM`
**File:** `electron/ipc/settingsHandler.ts`
**Severity:** HIGH
**Issue:** `providers:test` took `providerId: string, modelId: string` from IPC and passed them directly to `callLLM()` with no validation. A crafted `providerId` could potentially cause unexpected behavior in the switch statement or in downstream URL/header construction.
**Fix:** Handler now validates both `providerId` and `modelId` against the same regex validators used for settings before passing to `callLLM`.

---

## MEDIUM Findings — All Fixed

### M1 — `history:save` Has No Size Limit on Transcript/Topsheet Content
**File:** `electron/ipc/settingsHandler.ts`
**Severity:** MEDIUM
**Issue:** `history:save` wrote the `item` object to disk without bounds checking. Transcript content could be arbitrarily large. No field validation was performed on the incoming `HistoryItem` object structure.
**Fix:** Added runtime validation of all required fields' types. Added size limits (10 MB for transcripts, 1 MB for topsheets). Serializes only known fields to the JSON output — arbitrary keys in the payload are never written to disk.

### M2 — `transcript:process` Has No Input Validation
**File:** `electron/ipc/claudeHandler.ts`
**Severity:** MEDIUM
**Issue:** Handler accepted `content` and `filename` as typed `string` at TypeScript level only. No runtime check, no size guard. A null/undefined/non-string IPC argument would crash at runtime. Enormous content could cause excessive memory use or hit API limits unexpectedly.
**Fix:** Added type and emptiness checks at the top of the handler. Added a 10 MB size guard on `content`. Both vars are now typed `unknown` in the handler signature and narrowed explicitly.

### M3 — `app:openExternal` Does Not Validate Input Type or Length
**File:** `electron/main.ts`
**Severity:** MEDIUM
**Issue:** Handler accepted `url: string` but only validated the parsed protocol. A non-string IPC argument would throw inside `new URL()`. No length limit — an arbitrarily long string could be passed.
**Fix:** Added `typeof url !== 'string'` check and `url.length > 2048` guard before any processing. Parameter now typed `unknown`.

### M4 — CSP Missing `form-action`, `worker-src`, `frame-ancestors`
**File:** `index.html`
**Severity:** MEDIUM
**Issue:** The Content-Security-Policy header was solid but missing three directives: `form-action` (could allow form submission to external origins), `worker-src` (could allow Web Workers to load scripts), and `frame-ancestors` (defense in depth against framing).
**Fix:** Added `form-action 'none'; worker-src 'none'; frame-ancestors 'none';` to the CSP meta tag.

### M5 — `preload.ts` Used `any` Types for Settings Arguments
**File:** `electron/preload.ts`
**Severity:** MEDIUM
**Issue:** `updateSettings` was typed `(settings: any)` and `setSetting` was `(value: any)`. `any` in the preload context is significant — the preload bridge is the trust boundary between renderer and main.
**Fix:** Added `PartialSettings` and `HistoryPayload` typed interfaces to preload.ts. `updateSettings` now accepts `PartialSettings`, `setSetting` accepts `unknown`.

### M6 — `llmService.ts` Had `any[]` Typed Message Arrays and Untyped Response Parsing
**File:** `electron/ipc/providers/llmService.ts`
**Severity:** MEDIUM
**Issue:** All 7 provider functions used `const messages: any[]` for building chat message payloads. `response.json()` was untyped (implicitly `any`), meaning unchecked property access like `data.choices[0].message.content` would throw a cryptic runtime error if the response differed.
**Fix:** Added `ChatMessage` and `GeminiMessage` typed interfaces. All message arrays now typed `ChatMessage[]` or `GeminiMessage[]`. All `response.json()` calls now cast to explicit typed interfaces. Added null-safety checks on response content before accessing `.content` — throws a descriptive error if the format is unexpected.

### M7 — `providerService.ts` Had `any` Typed Callbacks and No Null Guard on Model IDs
**File:** `electron/ipc/providers/providerService.ts`
**Severity:** MEDIUM
**Issue:** `response.json()` was untyped. Filter/map callbacks used `(m: any)`. `m.id.toUpperCase()`, `m.name.includes()` etc. would throw if the API returned a model object without those fields. `refreshProviderModels` accepted a raw `string` with no format validation.
**Fix:** Added `RawModelEntry` interface. All `response.json()` calls now cast to typed interfaces. All map/filter callbacks use the typed interface. Added null guards via `.filter((m) => typeof m.id === 'string')` before any string operations. `refreshProviderModels` now validates the incoming `providerId` against the allowed pattern before use.

---

## LOW Findings — Logged, Not Fixed

### L1 — `sandbox: false` on Main Window WebPreferences
**File:** `electron/main.ts`
**Severity:** LOW
**Note:** `sandbox: false` is set on the main window because the preload script requires Node.js access (contextBridge). This is the correct Electron pattern when contextIsolation is true. It is documented in a comment in the code. No action required, but noted as an intentional tradeoff.

### L2 — Eight Provider Functions in llmService.ts Are Structurally Duplicate
**File:** `electron/ipc/providers/llmService.ts`
**Severity:** LOW
**Note:** The 8 LLM provider functions share an identical structure. This is a code quality observation only. The audit instructions explicitly say "do NOT refactor into a generic function, that's architectural." Logged for awareness.

### L3 — Settings Loaded from Disk on Every IPC Call (No Cache)
**File:** `electron/ipc/claudeHandler.ts`, `electron/ipc/settingsHandler.ts`
**Severity:** LOW
**Note:** `loadSettings()` reads from disk on every `transcript:process` call. For this app's usage pattern this is fine, but a hot-path cache would reduce I/O. Not a bug, not a security issue.

### L4 — `app:openExternal` Does Not Log Rejected URLs
**File:** `electron/main.ts`
**Severity:** LOW
**Note:** Silently dropping invalid URL requests makes it hard to debug issues in production builds. A `console.warn` for rejected URLs (without logging the URL content itself) would help diagnostics.

---

## Electron Security Checklist

| Check | Status |
|-------|--------|
| `contextIsolation: true` | PASS |
| `nodeIntegration: false` | PASS |
| `sandbox: false` (main window) | INTENTIONAL — required for preload, isolated by contextBridge |
| `sandbox: true` (PDF export window) | FIXED (was missing, now added) |
| External URL validation | PASS + HARDENED (type check + length limit added) |
| No remote module usage | PASS |
| Preload exposes minimal surface | PASS |
| CSP present and strict | PASS + HARDENED |
| IPC input validation | FIXED (all handlers now validate inputs) |

---

## Files Modified

| File | Changes |
|------|---------|
| `electron/ipc/providers/llmService.ts` | Added sanitizeApiError(), typed interfaces (ChatMessage, GeminiMessage), response format validation, no more raw error bodies |
| `electron/ipc/fileHandler.ts` | PDF window memory leak fixed with try/finally + destroy(), file:read path leak fixed, input type validation added |
| `electron/ipc/settingsHandler.ts` | Added SETTINGS_VALIDATORS, validateSettingsPartial(), history:save size limits and field validation, providers:test input validation |
| `electron/ipc/claudeHandler.ts` | transcript:process input validation and 10 MB size guard added |
| `electron/ipc/providers/providerService.ts` | Typed response parsing with RawModelEntry, null guards on model IDs, refreshProviderModels validated |
| `electron/main.ts` | app:openExternal type and length validation added |
| `index.html` | CSP hardened with form-action, worker-src, frame-ancestors directives |
| `electron/preload.ts` | any types replaced with PartialSettings/HistoryPayload interfaces |

---

*END OF AUDIT REPORT*
