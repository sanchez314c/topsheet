import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron'
import path from 'path'
import { setupFileHandlers } from './ipc/fileHandler'
import { setupClaudeHandlers } from './ipc/claudeHandler'
import { setupSettingsHandlers } from './ipc/settingsHandler'

// ── Platform detection ──
const isMac = process.platform === 'darwin'
const isLinux = process.platform === 'linux'

// ── Platform-specific Chromium flags ──
// Must be set BEFORE app.ready — works in source AND packaged builds.
if (isLinux) {
  app.commandLine.appendSwitch('no-sandbox')
  app.commandLine.appendSwitch('enable-transparent-visuals')
  app.commandLine.appendSwitch('disable-gpu-compositing')  // NOT --disable-gpu (too aggressive)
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
    height: 812,
    minWidth: 900,
    minHeight: 600,
    frame: false,                          // NO native chrome — CRITICAL
    transparent: true,                     // Alpha channel enabled
    backgroundColor: '#00000000',          // Fully transparent
    hasShadow: false,                      // NO OS shadow — CSS handles depth
    resizable: true,
    roundedCorners: true,
    // macOS ONLY — do NOT set titleBarStyle on Linux/Windows
    ...(isMac ? { titleBarStyle: 'hiddenInset' as const } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,                      // Required for preload script functionality
      // NEVER set experimentalFeatures: true — it BREAKS contextBridge IPC on Linux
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

  // Security: never spawn app-privileged child windows from renderer content.
  // A window.open child would inherit this window's preload bridge
  // (sandbox:false), exposing the full IPC surface. Delegate http/https/
  // mailto links to the OS browser instead; deny everything else.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url)
      if (['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
        shell.openExternal(url)
      }
    } catch {
      // malformed URL — ignore
    }
    return { action: 'deny' }
  })

  // Security: block in-app navigation away from the app's own content.
  mainWindow.webContents.on('will-navigate', (event, url) => {
    try {
      if (new URL(url).protocol !== 'file:') event.preventDefault()
    } catch {
      event.preventDefault()
    }
  })

  // Show when ready to prevent white flash
  // 300ms delay on Linux for transparent visual initialization
  mainWindow.once('ready-to-show', () => {
    if (isLinux) {
      setTimeout(() => mainWindow?.show(), 300)
    } else {
      mainWindow?.show()
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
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
ipcMain.handle('minimize-window', async () => {
  if (mainWindow) mainWindow.minimize()
})

ipcMain.handle('maximize-window', async () => {
  if (mainWindow) {
    mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
  }
})

ipcMain.handle('close-window', async () => {
  if (mainWindow) mainWindow.close()
})

// Initialize IPC handlers
setupFileHandlers()
setupClaudeHandlers()
setupSettingsHandlers()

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
    // Invalid URL — silently reject
  }
})
