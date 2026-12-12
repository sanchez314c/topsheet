import { useState, useEffect, useRef } from 'react'
import { Eye, EyeOff, X as ClearIcon, Loader2, CheckCircle2, XCircle } from 'lucide-react'

type KeySource = 'override' | 'env' | 'oauth-file' | 'none'

interface ProviderCardProvider {
  id: string
  name: string
  envKey: string
  authType: 'bearer' | 'x-api-key' | 'oauth-bearer' | 'none'
  providerType: 'api-key' | 'subscription' | 'local'
  available: boolean
  keySource: KeySource
  maskedKey: string
  resolvedBaseUrl: string
  models: Array<{ id: string; name: string; contextWindow?: number }>
}

interface ProviderCardProps {
  provider: ProviderCardProvider
  onKeyChange: (providerId: string, newKey: string) => Promise<void>
  onBaseUrlChange: (providerId: string, newBaseUrl: string) => Promise<void>
  onRefreshModels: (providerId: string) => Promise<void>
  onRunTest?: (providerId: string) => void  // Parent-driven "Test All"
  testTrigger?: number  // Increment to force re-run (Test All)
}

interface TestDisplay {
  state: 'idle' | 'running' | 'success' | 'error'
  label: string
  expiresAt?: number
}

const COOLDOWN_MS = 2000
const RESULT_TTL_MS = 10000

export function ProviderCard({
  provider,
  onKeyChange,
  onBaseUrlChange,
  onRefreshModels,
  testTrigger,
}: ProviderCardProps) {
  const [keyDraft, setKeyDraft] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [baseUrlDraft, setBaseUrlDraft] = useState(provider.resolvedBaseUrl)
  const [selectedTestModel, setSelectedTestModel] = useState(provider.models[0]?.id ?? '')
  const [testDisplay, setTestDisplay] = useState<TestDisplay>({ state: 'idle', label: 'Test' })
  const lastTestRef = useRef<number>(0)

  const isKeyProvider = provider.authType !== 'none'
  const isOAuth = provider.authType === 'oauth-bearer'

  // Sync defaults when provider.models changes (after fetch)
  useEffect(() => {
    if (!selectedTestModel && provider.models.length > 0) {
      setSelectedTestModel(provider.models[0].id)
    }
  }, [provider.models, selectedTestModel])

  useEffect(() => {
    setBaseUrlDraft(provider.resolvedBaseUrl)
  }, [provider.resolvedBaseUrl])

  // Auto-revert test result label after TTL
  useEffect(() => {
    if (testDisplay.state !== 'success' && testDisplay.state !== 'error') return
    const expiresAt = testDisplay.expiresAt
    if (!expiresAt) return
    const remaining = expiresAt - Date.now()
    if (remaining <= 0) {
      setTestDisplay({ state: 'idle', label: 'Test' })
      return
    }
    const t = setTimeout(() => setTestDisplay({ state: 'idle', label: 'Test' }), remaining)
    return () => clearTimeout(t)
  }, [testDisplay])

  async function runTest() {
    const now = Date.now()
    if (now - lastTestRef.current < COOLDOWN_MS) return  // 2s cooldown
    if (testDisplay.state === 'running') return
    if (!selectedTestModel) return
    lastTestRef.current = now

    setTestDisplay({ state: 'running', label: 'Testing…' })
    try {
      const result = await window.electronAPI?.aiProbe(provider.id, selectedTestModel)
      if (!result) throw new Error('No API')
      if (result.ok) {
        setTestDisplay({
          state: 'success',
          label: `✓ ${result.ms}ms`,
          expiresAt: Date.now() + RESULT_TTL_MS,
        })
      } else {
        const cls = result.errorClass ?? 'unknown'
        const status = result.httpStatus ? `${result.httpStatus} ` : ''
        const labelMap: Record<string, string> = {
          auth: `✗ ${status}Auth`,
          offline: '✗ Offline',
          timeout: '✗ Timeout',
          rate: `✗ ${status}Rate`,
          server: `✗ ${status}Server`,
          unknown: `✗ ${status}Error`,
        }
        setTestDisplay({
          state: 'error',
          label: labelMap[cls] ?? '✗ Error',
          expiresAt: Date.now() + RESULT_TTL_MS,
        })
      }
    } catch (err) {
      setTestDisplay({
        state: 'error',
        label: '✗ Error',
        expiresAt: Date.now() + RESULT_TTL_MS,
      })
    }
  }

  // React to Test All trigger from parent
  useEffect(() => {
    if (testTrigger && testTrigger > 0 && provider.available && selectedTestModel) {
      runTest()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testTrigger])

  async function commitKey() {
    if (!keyDraft) return
    await onKeyChange(provider.id, keyDraft)
    setKeyDraft('')
    setShowKey(false)
    await onRefreshModels(provider.id)
  }

  async function clearKey() {
    await onKeyChange(provider.id, '')
    setKeyDraft('')
    await onRefreshModels(provider.id)
  }

  async function commitBaseUrl() {
    if (baseUrlDraft === provider.resolvedBaseUrl) return
    await onBaseUrlChange(provider.id, baseUrlDraft)
    await onRefreshModels(provider.id)
  }

  // ── Status dot color ──
  const statusColor = !provider.available
    ? 'var(--status-offline)'
    : provider.models.length > 0
      ? 'var(--success)'
      : 'var(--warning)'
  const statusText = !provider.available
    ? (isKeyProvider ? 'No key' : 'Offline')
    : provider.models.length > 0
      ? `Connected (${provider.models.length} models)`
      : 'Connected (no models fetched)'

  const keyLabel = isOAuth ? 'OAuth Token' : 'API Key'
  const keyPlaceholder = provider.maskedKey || (isKeyProvider ? `Set ${keyLabel}…` : 'Local — no key needed')

  return (
    <div
      className="glass-card"
      style={{
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {/* Header row: name + source badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <h4 style={{
          margin: 0,
          fontSize: 'var(--font-size-md)',
          fontWeight: 600,
          color: 'var(--text-heading)',
        }}>
          {provider.name}
        </h4>
        <SourceBadge source={provider.keySource} />
      </div>

      {/* Key field (hidden for Ollama) */}
      {isKeyProvider && (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <label style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-muted)',
            minWidth: '80px',
          }}>
            {keyLabel}
          </label>
          <input
            type={showKey ? 'text' : 'password'}
            value={keyDraft}
            onChange={(e) => setKeyDraft(e.target.value)}
            onBlur={commitKey}
            placeholder={keyPlaceholder}
            style={{
              flex: 1,
              background: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 10px',
              color: 'var(--text-primary)',
              fontSize: 'var(--font-size-sm)',
              fontFamily: "'JetBrains Mono', monospace",
            }}
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="button"
            title={showKey ? 'Hide' : 'Show'}
            onClick={() => setShowKey(!showKey)}
            className="btn-icon"
            style={{ padding: '4px', width: '28px', height: '28px' }}
          >
            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            type="button"
            title="Clear override"
            onClick={clearKey}
            className="btn-icon"
            style={{ padding: '4px', width: '28px', height: '28px' }}
            disabled={provider.keySource !== 'override'}
          >
            <ClearIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Base URL */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <label style={{
          fontSize: 'var(--font-size-xs)',
          color: 'var(--text-muted)',
          minWidth: '80px',
        }}>
          Base URL
        </label>
        <input
          type="text"
          value={baseUrlDraft}
          onChange={(e) => setBaseUrlDraft(e.target.value)}
          onBlur={commitBaseUrl}
          style={{
            flex: 1,
            background: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 10px',
            color: 'var(--text-primary)',
            fontSize: 'var(--font-size-sm)',
            fontFamily: "'JetBrains Mono', monospace",
          }}
          spellCheck={false}
        />
      </div>

      {/* Status line */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'var(--font-size-xs)' }}>
        <span style={{
          display: 'inline-block',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: statusColor,
          boxShadow: provider.available ? `0 0 8px ${statusColor}` : 'none',
          flexShrink: 0,
        }} />
        <span style={{ color: 'var(--text-secondary)' }}>{statusText}</span>
      </div>

      {/* Test row */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <label style={{
          fontSize: 'var(--font-size-xs)',
          color: 'var(--text-muted)',
          minWidth: '80px',
        }}>
          Test Model
        </label>
        <select
          value={selectedTestModel}
          onChange={(e) => setSelectedTestModel(e.target.value)}
          disabled={provider.models.length === 0}
          style={{
            flex: 1,
            background: 'var(--bg-input)',
            border: '1px solid var(--border-input)',
            borderRadius: 'var(--radius-sm)',
            padding: '6px 10px',
            color: 'var(--text-primary)',
            fontSize: 'var(--font-size-sm)',
            cursor: provider.models.length === 0 ? 'not-allowed' : 'pointer',
          }}
        >
          {provider.models.length === 0 && <option value="">— no models —</option>}
          {provider.models.map(m => (
            <option key={m.id} value={m.id}>{m.name || m.id}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={runTest}
          disabled={!provider.available || !selectedTestModel || testDisplay.state === 'running'}
          className="btn-secondary"
          style={{
            padding: '6px 12px',
            fontSize: 'var(--font-size-xs)',
            minWidth: '96px',
            justifyContent: 'center',
            background:
              testDisplay.state === 'success' ? 'var(--accent-teal-dim)'
              : testDisplay.state === 'error' ? 'rgba(239,68,68,0.15)'
              : undefined,
            borderColor:
              testDisplay.state === 'success' ? 'var(--border-glow)'
              : testDisplay.state === 'error' ? 'rgba(239,68,68,0.4)'
              : undefined,
            color:
              testDisplay.state === 'success' ? 'var(--accent-teal)'
              : testDisplay.state === 'error' ? 'var(--error)'
              : undefined,
          }}
        >
          {testDisplay.state === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
          {testDisplay.state === 'success' && <CheckCircle2 className="w-3 h-3" />}
          {testDisplay.state === 'error' && <XCircle className="w-3 h-3" />}
          <span>{testDisplay.label}</span>
        </button>
      </div>
    </div>
  )
}

function SourceBadge({ source }: { source: KeySource }) {
  const map: Record<KeySource, { label: string; color: string }> = {
    override: { label: 'OVERRIDE', color: 'var(--accent-purple)' },
    env: { label: 'ENV', color: 'var(--accent-teal)' },
    'oauth-file': { label: 'OAUTH FILE', color: 'var(--accent-blue)' },
    none: { label: 'NONE', color: 'var(--text-dim)' },
  }
  const entry = map[source]
  return (
    <span style={{
      fontSize: '10px',
      fontWeight: 600,
      padding: '2px 8px',
      borderRadius: 'var(--radius-full)',
      background: 'rgba(255,255,255,0.04)',
      color: entry.color,
      border: `1px solid ${entry.color}33`,
      letterSpacing: '0.05em',
    }}>
      {entry.label}
    </span>
  )
}
