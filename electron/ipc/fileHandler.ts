import { ipcMain, dialog, BrowserWindow } from 'electron'
import fs from 'fs/promises'
import path from 'path'

export function setupFileHandlers() {
  // security: renderer may only read files the user picked via file:select in
  // this session. Absolute paths from anywhere else are rejected outright.
  const allowedPaths = new Set<string>()

  // File selection dialog
  ipcMain.handle('file:select', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'Text Files', extensions: ['txt', 'md'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    })

    if (result.canceled) {
      return null
    }

    allowedPaths.add(path.resolve(result.filePaths[0]))
    return result.filePaths[0]
  })

  // Read file contents — only allow files the user explicitly selected via dialog.
  // The file path originates from Electron's native dialog so it is already user-
  // authorized; we still sanitize to prevent any renderer-side manipulation.
  ipcMain.handle('file:read', async (_event, filePath: string) => {
    try {
      if (typeof filePath !== 'string' || !filePath) {
        throw new Error('Invalid file path')
      }
      // Reject null bytes (C-string injection) and explicit traversal segments
      if (filePath.includes('\0') || filePath.includes('..')) {
        throw new Error('Invalid file path')
      }
      // Path must be absolute
      if (!path.isAbsolute(filePath)) {
        throw new Error('Invalid file path')
      }
      const resolvedPath = path.resolve(filePath)
      // security: reject any path the user did not select via the dialog
      if (!allowedPaths.has(resolvedPath)) {
        throw new Error('Invalid file path')
      }
      // Normalize trailing separators before comparison (handles both / and \)
      const normalizedInput = filePath.replace(/[/\\]+$/, '')
      if (resolvedPath !== normalizedInput) {
        throw new Error('Invalid file path')
      }
      const content = await fs.readFile(resolvedPath, 'utf-8')
      return content
    } catch (error) {
      // Do NOT forward the OS error message — it may contain the full resolved path
      const msg = (error as Error).message
      if (msg === 'Invalid file path') throw error
      console.error('Error reading file:', error)
      throw new Error('Failed to read file')
    }
  })

  // Save processed transcript
  ipcMain.handle('file:save', async (_event, filename: string, content: string) => {
    try {
      const result = await dialog.showSaveDialog({
        defaultPath: filename,
        filters: [
          { name: 'Markdown', extensions: ['md'] },
          { name: 'Text', extensions: ['txt'] }
        ]
      })

      if (result.canceled || !result.filePath) {
        return null
      }

      await fs.writeFile(result.filePath, content, 'utf-8')
      return result.filePath
    } catch (error) {
      console.error('Error saving file:', error)
      throw new Error(`Failed to save file: ${(error as Error).message}`)
    }
  })

  // Export to PDF
  ipcMain.handle('file:exportPdf', async (_event, filename: string, content: string) => {
    // Validate inputs
    if (typeof filename !== 'string' || typeof content !== 'string') {
      throw new Error('Invalid arguments for PDF export')
    }

    const result = await dialog.showSaveDialog({
      defaultPath: filename.replace(/\.(md|txt)$/, '') + '.pdf',
      filters: [
        { name: 'PDF', extensions: ['pdf'] }
      ]
    })

    if (result.canceled || !result.filePath) {
      return null
    }

    // Create a hidden window to render the content.
    // IMPORTANT: always destroy pdfWindow in both success and error paths.
    const pdfWindow = new BrowserWindow({
      width: 800,
      height: 600,
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      }
    })

    try {
      // Convert markdown to styled HTML
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              font-size: 12px;
              line-height: 1.6;
              color: #1a1a1a;
              max-width: 100%;
              padding: 40px;
              background: white;
            }
            h1 { font-size: 24px; margin-top: 0; color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 8px; }
            h2 { font-size: 18px; color: #1e293b; margin-top: 24px; }
            h3 { font-size: 14px; color: #334155; margin-top: 16px; }
            pre { background: #f1f5f9; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 11px; }
            code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 11px; }
            blockquote { border-left: 4px solid #3b82f6; margin: 16px 0; padding-left: 16px; color: #475569; }
            ul, ol { padding-left: 24px; }
            li { margin: 4px 0; }
            hr { border: none; border-top: 1px solid #e2e8f0; margin: 24px 0; }
            strong { color: #0f172a; }
            em { color: #475569; }
          </style>
        </head>
        <body>
          <h1>TopSheet Analysis</h1>
          <pre style="white-space: pre-wrap; word-wrap: break-word;">${content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
        </body>
        </html>
      `

      await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`)

      // Wait for content to render
      await new Promise(resolve => setTimeout(resolve, 500))

      // Generate PDF
      const pdfData = await pdfWindow.webContents.printToPDF({
        pageSize: 'A4',
        margins: { top: 0.5, bottom: 0.5, left: 0.5, right: 0.5 },
        printBackground: true,
      })

      await fs.writeFile(result.filePath, pdfData)
      return result.filePath
    } catch (error) {
      console.error('Error exporting PDF:', error)
      throw new Error(`Failed to export PDF: ${(error as Error).message}`)
    } finally {
      // Always destroy the window — prevents memory leak regardless of success/failure
      if (!pdfWindow.isDestroyed()) {
        pdfWindow.destroy()
      }
    }
  })
}
