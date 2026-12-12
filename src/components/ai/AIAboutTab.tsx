import { useState, useEffect } from 'react'
import { RefreshCw, Search, Download, Upload } from 'lucide-react'

export function AIAboutTab() {
  const [diag, setDiag] = useState<AIModalDiagnostics | null>(null)
  const [envCount, setEnvCount] = useState<number | null>(null)
  const [status, setStatus] = useState<string>('')
  const [busy, setBusy] = useState<string>('')

  async function loadDiagnostics() {
    if (!window.electronAPI) return
    const d = await window.electronAPI.aiDiagnostics()
    setDiag(d)
    const e = await window.electronAPI.aiRescanEnv()
    setEnvCount(e.count)
  }

  useEffect(() => {
    loadDiagnostics()
  }, [])

  async function refreshModelCache() {
    if (!window.electronAPI) return
    setBusy('models')
    setStatus('Refreshing model cache…')
    try {
      const r = await window.electronAPI.aiRefreshModelCache()
      setStatus(`${r.totalModels} models available across connected providers.`)
      await loadDiagnostics()
    } finally {
      setBusy('')
    }
  }

  async function rescanEnv() {
    if (!window.electronAPI) return
    setBusy('env')
    setStatus('Re-scanning env vars…')
    try {
      const r = await window.electronAPI.aiRescanEnv()
      setEnvCount(r.count)
      setStatus(`${r.count} provider credentials detected in environment.`)
    } finally {
      setBusy('')
    }
  }

  async function exportSettings() {
    if (!window.electronAPI) return
    setBusy('export')
    try {
      const savedPath = await window.electronAPI.aiExportSettings()
      setStatus(savedPath ? `Exported to ${savedPath}` : 'Export cancelled')
    } finally {
      setBusy('')
    }
  }

  async function importSettings() {
    if (!window.electronAPI) return
    setBusy('import')
    try {
      const r = await window.electronAPI.aiImportSettings()
      if (r.imported) {
        setStatus('Settings imported. Restart or re-open AI Modal to see changes.')
        await loadDiagnostics()
      } else if (r.error) {
        setStatus(`Import failed: ${r.error}`)
      } else {
        setStatus('Import cancelled')
      }
    } finally {
      setBusy('')
    }
  }

  const rowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid var(--border-subtle)',
    fontSize: 'var(--font-size-sm)',
  } as const
  const labelStyle = { color: 'var(--text-secondary)' } as const
  const valueStyle = {
    color: 'var(--text-primary)',
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 'var(--font-size-xs)',
  } as const

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Version header */}
      <div className="glass-card" style={{ padding: '16px' }}>
        <h3 style={{
          margin: '0 0 8px 0',
          fontSize: 'var(--font-size-md)',
          fontWeight: 600,
          color: 'var(--text-heading)',
        }}>
          Universal API Provider Stack
        </h3>
        <p style={{
          margin: 0,
          fontSize: 'var(--font-size-sm)',
          color: 'var(--text-secondary)',
        }}>
          Spec version: <strong style={{ color: 'var(--accent-teal)' }}>{diag?.specVersion ?? '2.0.0-lite'}</strong>
          <br />
          17 providers, dynamic model fetching, OAuth (Anthropic Auth), SSE + NDJSON streaming.
        </p>
      </div>

      {/* Stats */}
      <div className="glass-card" style={{ padding: '16px' }}>
        <h4 style={{
          margin: '0 0 12px 0',
          fontSize: 'var(--font-size-sm)',
          fontWeight: 600,
          color: 'var(--text-heading)',
        }}>
          Status
        </h4>
        <div style={rowStyle}>
          <span style={labelStyle}>Providers configured</span>
          <span style={valueStyle}>{diag?.providersConfigured ?? '—'}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Providers connected</span>
          <span style={valueStyle}>{diag?.providersConnected ?? '—'}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Models available</span>
          <span style={valueStyle}>{diag?.totalModels ?? '—'}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Env vars detected</span>
          <span style={valueStyle}>{envCount ?? '—'}</span>
        </div>
      </div>

      {/* Paths */}
      <div className="glass-card" style={{ padding: '16px' }}>
        <h4 style={{
          margin: '0 0 12px 0',
          fontSize: 'var(--font-size-sm)',
          fontWeight: 600,
          color: 'var(--text-heading)',
        }}>
          Paths
        </h4>
        <div style={rowStyle}>
          <span style={labelStyle}>Env source</span>
          <span style={valueStyle}>{diag?.envVarSource ?? '—'}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Settings store</span>
          <span style={valueStyle}>{diag?.settingsStorePath ?? '—'}</span>
        </div>
        <div style={{ ...rowStyle, borderBottom: 'none' }}>
          <span style={labelStyle}>Token cache</span>
          <span style={valueStyle}>{diag?.tokenCacheLocation ?? '—'}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="glass-card" style={{ padding: '16px' }}>
        <h4 style={{
          margin: '0 0 12px 0',
          fontSize: 'var(--font-size-sm)',
          fontWeight: 600,
          color: 'var(--text-heading)',
        }}>
          Actions
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            onClick={refreshModelCache}
            disabled={busy !== ''}
            className="btn-secondary"
            style={{ padding: '8px 12px', fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
          >
            <RefreshCw className={`w-4 h-4 ${busy === 'models' ? 'animate-spin' : ''}`} />
            Refresh Model Cache
          </button>
          <button
            type="button"
            onClick={rescanEnv}
            disabled={busy !== ''}
            className="btn-secondary"
            style={{ padding: '8px 12px', fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
          >
            <Search className={`w-4 h-4 ${busy === 'env' ? 'animate-spin' : ''}`} />
            Re-scan Env Vars
          </button>
          <button
            type="button"
            onClick={exportSettings}
            disabled={busy !== ''}
            className="btn-secondary"
            style={{ padding: '8px 12px', fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
          >
            <Download className="w-4 h-4" />
            Export Settings
          </button>
          <button
            type="button"
            onClick={importSettings}
            disabled={busy !== ''}
            className="btn-secondary"
            style={{ padding: '8px 12px', fontSize: 'var(--font-size-sm)', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}
          >
            <Upload className="w-4 h-4" />
            Import Settings
          </button>
        </div>

        {status && (
          <div style={{
            marginTop: '12px',
            padding: '8px 12px',
            background: 'var(--accent-teal-dim)',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--font-size-xs)',
            color: 'var(--accent-teal)',
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {status}
          </div>
        )}
      </div>
    </div>
  )
}
