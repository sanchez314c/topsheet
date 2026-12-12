// Universal API Provider Stack v2.0.0-lite — AI Modal IPC handlers
// Endpoints:
//   ai:probe             — Test probe with wall-clock latency + error class
//   ai:diagnostics       — Tab 2 About dashboard data
//   ai:refreshModelCache — Force refetch models for all providers
//   ai:rescanEnv         — Count how many provider env vars are configured
//   ai:exportSettings    — Save current settings.json to user-picked path
//   ai:importSettings    — Load settings.json from user-picked path
//
// Kept separate from settingsHandler.ts to avoid coupling settings CRUD with
// the AI Modal API surface (the modal is a standalone component per spec).

import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import { testProvider, TestResult } from './providers/llmService'
import { getAvailableProviders } from './providers/providerService'
import { SUPPORTED_PROVIDERS } from './providers/types'

const SETTINGS_FILE = path.join(os.homedir(), '.config', 'topsheet', 'settings.json')
const CREDENTIALS_PATH = path.join(os.homedir(), '.claude', '.credentials.json')

const PROVIDER_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/
const MODEL_ID_RE = /^[a-zA-Z0-9._:\/-]{1,128}$/

export function setupAIModalHandlers() {
  // Test probe — wall-clock latency + classified error
  ipcMain.handle('ai:probe', async (_event, providerId: unknown, modelId: unknown): Promise<TestResult> => {
    if (typeof providerId !== 'string' || !PROVIDER_ID_RE.test(providerId)) {
      return {
        ok: false,
        ms: 0,
        errorClass: 'unknown',
        errorMessage: 'Invalid provider ID',
        timestamp: Date.now(),
      }
    }
    if (typeof modelId !== 'string' || !MODEL_ID_RE.test(modelId)) {
      return {
        ok: false,
        ms: 0,
        errorClass: 'unknown',
        errorMessage: 'Invalid model ID',
        timestamp: Date.now(),
      }
    }
    return testProvider(providerId, modelId)
  })

  // Diagnostics dashboard — LITE variant (no param registry fields)
  ipcMain.handle('ai:diagnostics', async () => {
    const providers = await getAvailableProviders()
    const connected = providers.filter(p => p.available && p.models.length > 0).length
    const totalModels = providers.reduce((sum, p) => sum + p.models.length, 0)

    return {
      specVersion: '2.0.0-lite',
      providersConfigured: providers.length,
      providersConnected: connected,
      totalModels,
      envVarSource: '~/.bashrc (auto-loaded at launch)',
      settingsStorePath: SETTINGS_FILE,
      tokenCacheLocation: CREDENTIALS_PATH,
    }
  })

  // Force refetch models across all providers
  ipcMain.handle('ai:refreshModelCache', async () => {
    const providers = await getAvailableProviders()
    const totalModels = providers.reduce((sum, p) => sum + p.models.length, 0)
    return { totalModels }
  })

  // Count env-configured provider keys (how many keys are set in process.env)
  ipcMain.handle('ai:rescanEnv', async () => {
    let count = 0
    for (const p of SUPPORTED_PROVIDERS) {
      const v = process.env[p.envKey]
      if (v && v.trim().length > 0) count += 1
    }
    // Separate check for Claude Max OAuth file
    try {
      const raw = await fs.readFile(CREDENTIALS_PATH, 'utf-8')
      const creds = JSON.parse(raw) as { claudeAiOauth?: { accessToken?: string } }
      if (creds.claudeAiOauth?.accessToken) count += 1
    } catch { /* no credentials file */ }
    return { count }
  })

  // Export settings.json to user-picked path
  ipcMain.handle('ai:exportSettings', async () => {
    const win = BrowserWindow.getFocusedWindow()
    if (!win) return null
    const result = await dialog.showSaveDialog(win, {
      title: 'Export AI Settings',
      defaultPath: 'topsheet-ai-settings.json',
      filters: [{ name: 'JSON', extensions: ['json'] }],
    })
    if (result.canceled || !result.filePath) return null

    try {
      const raw = await fs.readFile(SETTINGS_FILE, 'utf-8')
      // Strip sensitive apiKeys before export — users share settings, not secrets
      const parsed = JSON.parse(raw) as Record<string, unknown>
      delete parsed.apiKeys
      await fs.writeFile(result.filePath, JSON.stringify(parsed, null, 2))
      return result.filePath
    } catch (err) {
      console.error('ai:exportSettings error:', err)
      return null
    }
  })

  // Import settings.json from user-picked path (merges, does not overwrite)
  ipcMain.handle('ai:importSettings', async () => {
    const win = BrowserWindow.getFocusedWindow()
    if (!win) return { imported: false, error: 'No active window' }
    const result = await dialog.showOpenDialog(win, {
      title: 'Import AI Settings',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile'],
    })
    if (result.canceled || result.filePaths.length === 0) {
      return { imported: false }
    }

    const srcPath = result.filePaths[0]
    // Path safety — reject traversal, null bytes, non-absolute
    if (srcPath.includes('\0') || srcPath.includes('..') || !path.isAbsolute(srcPath)) {
      return { imported: false, error: 'Invalid path' }
    }

    try {
      const raw = await fs.readFile(srcPath, 'utf-8')
      const incoming = JSON.parse(raw) as Record<string, unknown>

      // Read current, merge incoming (incoming wins except apiKeys which stays local)
      let current: Record<string, unknown> = {}
      try {
        current = JSON.parse(await fs.readFile(SETTINGS_FILE, 'utf-8'))
      } catch { /* first-time import */ }

      const merged = { ...current, ...incoming, apiKeys: current.apiKeys ?? {} }
      await fs.mkdir(path.dirname(SETTINGS_FILE), { recursive: true })
      await fs.writeFile(SETTINGS_FILE, JSON.stringify(merged, null, 2))
      return { imported: true }
    } catch (err) {
      return { imported: false, error: (err as Error).message }
    }
  })
}
