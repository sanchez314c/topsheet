import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron'
import path from 'path'
import fs from 'fs'
import { setupFileHandlers } from './ipc/fileHandler'
import { setupClaudeHandlers } from './ipc/claudeHandler'
import { setupSettingsHandlers } from './ipc/settingsHandler'
import { setupAIModalHandlers } from './ipc/aiModalHandler'
import { HyprlandWindowControls, execFilePort } from './hyprlandWindowControls'
import {
  WINDOW_CHROME_ARG,
  detectWindowChrome,
  needsX11ForAppResize,
  usesAppDrawnResize,
} from '../src/shared/windowChrome'
import { sanitizeBounds } from '../src/shared/windowResize'

// ── Zoom persistence (shared settings.json) ──
const SETTINGS_FILE = path.join(process.env.HOME || '', '.config', 'topsheet', 'settings.json')
const ZOOM_MIN = -3
const ZOOM_MAX = 5
const ZOOM_STEP = 0.5

function readZoomLevel(): number {
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8')
    const settings = JSON.parse(raw)
    const z = Number(settings.zoomLevel)
    if (!Number.isFinite(z)) return 0
    return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z))
  } catch {
    return 0
  }
}

function persistZoomLevel(level: number): void {
  try {
    let settings: Record<string, unknown> = {}
    try {
      settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'))
    } catch { /* file may not exist yet */ }
    settings.zoomLevel = level
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true })
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2))
  } catch (e) {
    console.warn('Failed to persist zoomLevel:', (e as Error).message)
  }
}

// ── Platform detection ──
const isMac = process.platform === 'darwin'
const isLinux = process.platform === 'linux'

// ── Window chrome: who draws the frameless window's edge ──
// Hyprland = 'compositor' (window IS the panel, compositor draws edge/shadow);
// everything else = 'app' (renderer draws a rounded shadow in a transparent margin).
// See src/shared/windowChrome.ts.
const windowChrome = detectWindowChrome(process.platform, process.env)

// Native Wayland cannot move a window, so left/top app-drawn resize would fail.
// Desktops that need app-drawn resize (GNOME, KDE...) run through XWayland instead.
// Must run before app ready.
if (needsX11ForAppResize(process.platform, process.env)) {
  app.commandLine.appendSwitch('ozone-platform', 'x11')
}

// Desktop-specific minimize/maximize on Hyprland (Electron's do nothing there).
const compositorWindowControls =
  windowChrome === 'compositor' ? new HyprlandWindowControls(execFilePort, process.pid) : undefined

// ── Platform-specific Chromium flags ──
// Must be set BEFORE app.ready — works in source AND packaged builds.
// Only enable-transparent-visuals per list-forge canonical pattern
// (reference_linux_electron_rounded_shadow.md). disable-gpu-compositing removed
// because it breaks alpha compositing (Electron issue #16808). Note: it must stay
// absent on Hyprland regardless — with show:false + ready-to-show it would stop the
// window from ever compositing a first frame on native Wayland. no-sandbox
// retained because this host requires it (unprivileged_userns_clone=0).
if (isLinux) {
  app.commandLine.appendSwitch('no-sandbox')
  app.commandLine.appendSwitch('enable-transparent-visuals')
  app.commandLine.appendSwitch('disable-gpu-sandbox')
}

// Handle creating/removing shortcuts on Windows when installing/uninstalling
try {
  if (process.platform === 'win32' && require('electron-squirrel-startup')) {
    app.quit()
  }
} catch (e) {
  // electron-squirrel-startup not installed, ignore
}

let mainWindow: BrowserWindow | null = null

const createWindow = () => {
  // Hide the default menu bar
  Menu.setApplicationMenu(null)

  // ── Dark Neo Glass: Frameless transparent window ──
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 843,
    minWidth: 900,
    minHeight: 600,
    frame: false,                          // NO native chrome — CRITICAL
    transparent: true,                     // Alpha channel enabled
    backgroundColor: '#00000000',          // Fully transparent
    hasShadow: false,                      // NO OS shadow — CSS handles depth
    // App-drawn chrome: the system border sits in the transparent margin, so the
    // renderer's own grab strips on the visible edge do the resizing instead.
    resizable: !usesAppDrawnResize(process.platform, windowChrome),
    roundedCorners: true,
    // macOS ONLY — do NOT set titleBarStyle on Linux/Windows
    ...(isMac ? { titleBarStyle: 'hiddenInset' as const } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,                      // Required for preload script functionality
      // NEVER set experimentalFeatures: true — it BREAKS contextBridge IPC on Linux
      // The preload is bundled by Vite, so it cannot reliably read the main process's
      // env; pass the detected window chrome in explicitly instead.
      additionalArguments: [`${WINDOW_CHROME_ARG}=${windowChrome}`],
    },
    show: false,
    icon: path.join(__dirname, '..', 'resources', 'icons', 'icon.png'),
  })

  // Load the index.html of the app
  // In dev, vite-plugin-electron sets process.env.VITE_DEV_SERVER_URL
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    // DevTools disabled - uncomment to debug:
    // mainWindow.webContents.openDevTools()
  } else {
    // In production, load from dist
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // Show when ready to prevent white flash
  // 300ms delay on Linux for transparent visual initialization
  mainWindow.once('ready-to-show', () => {
    // Restore persisted zoom level before reveal
    const saved = readZoomLevel()
    mainWindow?.webContents.setZoomLevel(saved)
    if (isLinux) {
      setTimeout(() => mainWindow?.show(), 300)
    } else {
      mainWindow?.show()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Navigation guard: prevent the renderer from navigating away from the app
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isDevServer = process.env.VITE_DEV_SERVER_URL && url.startsWith(process.env.VITE_DEV_SERVER_URL)
    const isFile = url.startsWith('file://')
    if (!isDevServer && !isFile) {
      event.preventDefault()
      console.warn('Blocked navigation to:', url)
    }
  })

  // ── Zoom shortcuts: Ctrl+= / Ctrl++ (zoom in), Ctrl+- (out), Ctrl+0 (reset) ──
  // Uses before-input-event instead of globalShortcut so keys don't hijack other apps.
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    if (!(input.control || input.meta)) return
    const wc = mainWindow?.webContents
    if (!wc) return

    if (input.key === '=' || input.key === '+') {
      const next = Math.min(ZOOM_MAX, wc.getZoomLevel() + ZOOM_STEP)
      wc.setZoomLevel(next)
      persistZoomLevel(next)
      event.preventDefault()
    } else if (input.key === '-') {
      const next = Math.max(ZOOM_MIN, wc.getZoomLevel() - ZOOM_STEP)
      wc.setZoomLevel(next)
      persistZoomLevel(next)
      event.preventDefault()
    } else if (input.key === '0') {
      wc.setZoomLevel(0)
      persistZoomLevel(0)
      event.preventDefault()
    }
  })
}

// This method will be called when Electron has finished initialization
app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    // On macOS, re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
  if (!isMac) {
    app.quit()
  }
})

// ── Window control IPC handlers ──
// On Hyprland, Electron's minimize()/maximize() do nothing, so the desktop's own
// commands are tried first (addressed to this window); on failure or elsewhere the
// Electron calls run as before.
ipcMain.handle('minimize-window', async () => {
  if (compositorWindowControls && (await compositorWindowControls.minimize().catch(() => false))) {
    return
  }
  if (mainWindow) mainWindow.minimize()
})

ipcMain.handle('maximize-window', async () => {
  if (
    compositorWindowControls &&
    (await compositorWindowControls.toggleMaximize().catch(() => false))
  ) {
    return
  }
  if (mainWindow) {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
  }
})

ipcMain.handle('close-window', async () => {
  if (mainWindow) mainWindow.close()
})

// ── App-drawn resize IPC (see src/shared/windowResize.ts) ──
// Bounds for the renderer's grab strips, validated and clamped to the minimum size
// declared in the BrowserWindow options above.
const MIN_WINDOW_SIZE = { width: 900, height: 600 }

ipcMain.handle('window:get-bounds', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return null
  return mainWindow.getBounds()
})

ipcMain.handle('window:set-bounds', (_event, value: unknown) => {
  const bounds = sanitizeBounds(value, MIN_WINDOW_SIZE)
  if (bounds && mainWindow && !mainWindow.isDestroyed()) mainWindow.setBounds(bounds)
})

// Initialize IPC handlers
setupFileHandlers()
setupClaudeHandlers()
setupSettingsHandlers()
setupAIModalHandlers()

// App info handlers
ipcMain.handle('app:getVersion', () => {
  return app.getVersion()
})

ipcMain.handle('app:getPlatform', () => {
  return process.platform
})

ipcMain.handle('app:openExternal', async (_event, url: unknown) => {
  const allowedProtocols = ['http:', 'https:', 'mailto:']
  try {
    if (typeof url !== 'string' || url.length > 2048) return
    const parsed = new URL(url)
    if (allowedProtocols.includes(parsed.protocol)) {
      await shell.openExternal(url)
    }
  } catch {
    // Invalid URL — reject silently, log for diagnostics
    console.warn('app:openExternal: rejected URL (invalid or disallowed protocol)')
  }
})
