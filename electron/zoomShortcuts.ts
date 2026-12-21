/**
 * Keyboard zoom for the main window (Ctrl+= in, Ctrl+- out, Ctrl+0 reset).
 *
 * Electron's default menu registers zoom-out as CmdOrCtrl+-, which misses on Linux
 * keyboard layouts that report the key differently, so zoom-in works but zoom-out does
 * not. Matching the key code before before-input-event fires works on every layout and
 * platform: '-', '_' and 'Subtract' all mean out; '=', '+' and 'Add' all mean in.
 * Ported from META Mover's ZoomShortcuts (src/main/runtime/ZoomShortcuts.ts).
 */
export interface ZoomKeyInput {
  type: string
  key: string
  control: boolean
  meta: boolean
  shift: boolean
  alt: boolean
}

export const ZOOM_MIN = -3
export const ZOOM_MAX = 5
const ZOOM_STEP = 0.5

const clamp = (level: number): number => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, level))

/** Returns the new zoom level for a zoom shortcut, or null if the key is not one. */
export function nextZoomLevel(
  input: ZoomKeyInput,
  current: number,
  platform: string
): number | null {
  if (input.type !== 'keyDown' || input.alt) return null
  // Cmd on macOS, Ctrl elsewhere — and only that modifier.
  const modifier = platform === 'darwin' ? input.meta : input.control
  if (!modifier) return null
  switch (input.key) {
    case '-':
    case '_':
    case 'Subtract':
      return clamp(current - ZOOM_STEP)
    case '=':
    case '+':
    case 'Add':
      return clamp(current + ZOOM_STEP)
    case '0':
      return 0
    default:
      return null
  }
}

interface ZoomableContents {
  getZoomLevel(): number
  setZoomLevel(level: number): void
  on(
    event: 'before-input-event',
    listener: (event: { preventDefault(): void }, input: ZoomKeyInput) => void
  ): void
}

/**
 * Attaches the zoom shortcuts to a window's webContents. `onZoomLevel`, when given,
 * is called after every change (main.ts persists the level to settings.json).
 */
export function attachZoomShortcuts(
  contents: ZoomableContents,
  platform: string,
  onZoomLevel?: (level: number) => void
): void {
  contents.on('before-input-event', (event, input) => {
    const next = nextZoomLevel(input, contents.getZoomLevel(), platform)
    if (next === null) return
    event.preventDefault()
    contents.setZoomLevel(next)
    onZoomLevel?.(next)
  })
}

// Attaching to the main window's webContents alone fails in apps that show
// content in BrowserViews/webviews: keys go to the focused surface and never
// reach the handler. Every zoomable surface type gets the shortcuts instead.
export const ZOOMABLE_CONTENTS_TYPES = ['window', 'browserView', 'webview']

interface TypedContents extends ZoomableContents {
  getType(): string
}

interface AppLike {
  on(
    event: 'web-contents-created',
    listener: (_event: unknown, contents: TypedContents) => void
  ): void
}

/**
 * Attaches zoom shortcuts to every webContents the app creates, so zoom works
 * on whatever surface has focus. Register once, before app ready.
 */
export function registerZoomShortcuts(
  app: AppLike,
  platform: string,
  onZoomLevel?: (level: number) => void
): void {
  app.on('web-contents-created', (_event, contents) => {
    if (!ZOOMABLE_CONTENTS_TYPES.includes(contents.getType())) return
    attachZoomShortcuts(contents, platform, onZoomLevel)
  })
}
