# Development Learnings

Hard-won insights from building TopSheet. Updated as new patterns are discovered.

---

## Electron on Linux: Transparent Windows

Getting a truly transparent frameless window on Linux took trial and error. The key is setting Chromium flags BEFORE `app.ready` — setting them after has no effect:

```typescript
if (isLinux) {
  app.commandLine.appendSwitch('no-sandbox')
  app.commandLine.appendSwitch('enable-transparent-visuals')
  app.commandLine.appendSwitch('disable-gpu-compositing')  // NOT --disable-gpu (too aggressive)
  app.commandLine.appendSwitch('disable-gpu-sandbox')
}
```

`--disable-gpu` (without `-compositing`) breaks everything. The correct flag is `--disable-gpu-compositing`.

Also: on Linux, call `.show()` with a 300ms delay after `ready-to-show` to let transparent visual initialization complete. Without the delay, the window appears with a white or black background flash.

---

## contextBridge IPC on Linux: No experimentalFeatures

Setting `experimentalFeatures: true` in `webPreferences` silently breaks `contextBridge` IPC on Linux. The preload API appears to load but all `ipcRenderer.invoke` calls fail. Don't set it.

---

## macOS titleBarStyle Conditional

`titleBarStyle: 'hiddenInset'` must be set ONLY on macOS. Setting it on Linux or Windows causes visual glitches. Use:

```typescript
...(isMac ? { titleBarStyle: 'hiddenInset' as const } : {})
```

---

## Drag Regions: Only Leaf Elements as No-Drag

Setting `-webkit-app-region: no-drag` on container elements (divs, sections) breaks child element click events on some platforms. The correct pattern is to set `no-drag` ONLY on the interactive leaf elements themselves: `button`, `input`, `select`, `textarea`, `a`, `label`.

---

## Google Gemini API Key in URL

The Gemini API documentation shows the key as a URL query parameter. This leaks the key in proxy logs, error messages, and browser history. Google's API also supports the `x-goog-api-key` header — use that instead.

---

## Settings Path: Use os.homedir(), Not process.env.HOME

`process.env.HOME` is undefined on Windows (Windows uses `USERPROFILE`). The empty string fallback creates paths at the filesystem root. Always use `os.homedir()` for cross-platform home directory paths.

---

## History IDs From Date.now()

Using `Date.now().toString()` as a history item ID works fine for human usage patterns but would collide if two transcripts were processed within the same millisecond. For production, use a UUID or a timestamp + random suffix.

---

## Vite Plugin Electron: Two Entry Points

`vite-plugin-electron` compiles both the main process and preload script. They need to be separate entries in the config or the preload gets bundled into main. Keep them separate:

```typescript
electron([
  { entry: 'electron/main.ts', vite: { build: { outDir: 'dist-electron' } } },
  { entry: 'electron/preload.ts', vite: { build: { outDir: 'dist-electron' } } }
])
```

---

## Collapsible Markdown Sections

The output from LLMs using the digest prompt has H2/H3 section headings. Parsing these into collapsible UI sections significantly improves readability for long topsheets. The pattern: split on `/^#{2,3}\s+(.+)$/` lines to get section titles, open first 3 by default, collapse the rest.

---

## React Markdown + remark-gfm

`react-markdown` alone doesn't render GitHub Flavored Markdown tables, strikethrough, or task list checkboxes. Always add `remark-gfm` as a plugin. The AI digest prompt generates tables and task lists.

---

## PDF Export Limitation

Electron's `printToPDF()` works well but doesn't understand markdown. The content has to be converted to HTML first. A `<pre>` tag preserves whitespace but doesn't render headings, bold, lists, etc. A full markdown-to-HTML conversion is needed for quality PDF output — the `remark`/`rehype` pipeline or `marked` library would work.

---

## Port 54254 for Dev Server

Default Vite port (5173) conflicts with other common dev tools. Setting a specific port in `vite.config.ts` prevents random conflicts:

```typescript
server: { port: 54254 }
```

The corresponding electron debug and inspect ports (55245, 55465) were chosen in the same non-standard range.

---

## Multi-Provider LLM Abstraction

7 of 8 providers use an OpenAI-compatible API (same JSON body format, `Authorization: Bearer` header, `/chat/completions` endpoint). Only Anthropic (SDK-based) and Google (different endpoint, different response shape) need separate implementations. Factoring the 7 identical patterns into a single `callOpenAICompatible(baseUrl, apiKey, ...)` function would reduce `llmService.ts` from 372 to ~100 lines.
