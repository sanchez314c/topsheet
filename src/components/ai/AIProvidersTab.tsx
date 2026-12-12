import { useState } from 'react'
import { RefreshCw, Zap } from 'lucide-react'
import { ProviderCard } from './ProviderCard'

interface Model {
  id: string
  name: string
  contextWindow?: number
}

export interface Provider {
  id: string
  name: string
  envKey: string
  authType: 'bearer' | 'x-api-key' | 'oauth-bearer' | 'none'
  providerType: 'api-key' | 'subscription' | 'local'
  available: boolean
  keySource: 'override' | 'env' | 'oauth-file' | 'none'
  maskedKey: string
  resolvedBaseUrl: string
  models: Model[]
}

interface AIProvidersTabProps {
  providers: Provider[]
  defaultProviderId: string
  defaultModelId: string
  onDefaultProviderChange: (providerId: string) => void
  onDefaultModelChange: (modelId: string) => void
  onRefreshAll: () => Promise<void>
  onProviderUpdate: () => Promise<void>  // Re-fetch after key/baseUrl change
}

export function AIProvidersTab({
  providers,
  defaultProviderId,
  defaultModelId,
  onDefaultProviderChange,
  onDefaultModelChange,
  onRefreshAll,
  onProviderUpdate,
}: AIProvidersTabProps) {
  const [refreshing, setRefreshing] = useState(false)
  const [testAllTrigger, setTestAllTrigger] = useState(0)

  const defaultProvider = providers.find(p => p.id === defaultProviderId)
  const modelsForDefault = defaultProvider?.models ?? []

  async function handleKeyChange(providerId: string, newKey: string) {
    await window.electronAPI?.setProviderKey(providerId, newKey)
    await onProviderUpdate()
  }

  async function handleBaseUrlChange(providerId: string, newBaseUrl: string) {
    await window.electronAPI?.setProviderBaseUrl(providerId, newBaseUrl)
    await onProviderUpdate()
  }

  async function handleRefreshModels(_providerId: string) {
    await onProviderUpdate()
  }

  async function handleRefreshAll() {
    setRefreshing(true)
    try {
      await onRefreshAll()
    } finally {
      setRefreshing(false)
    }
  }

  function handleTestAll() {
    // Trigger all provider cards to re-run their test
    setTestAllTrigger(prev => prev + 1)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Default provider + model selectors */}
      <div className="glass-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-secondary)',
            minWidth: '140px',
          }}>
            Default Provider
          </label>
          <select
            value={defaultProviderId}
            onChange={(e) => onDefaultProviderChange(e.target.value)}
            style={{
              flex: 1,
              background: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 12px',
              color: 'var(--text-primary)',
              fontSize: 'var(--font-size-sm)',
            }}
          >
            {providers.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-secondary)',
            minWidth: '140px',
          }}>
            Default Model
          </label>
          <select
            value={defaultModelId}
            onChange={(e) => onDefaultModelChange(e.target.value)}
            disabled={modelsForDefault.length === 0}
            style={{
              flex: 1,
              background: 'var(--bg-input)',
              border: '1px solid var(--border-input)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 12px',
              color: 'var(--text-primary)',
              fontSize: 'var(--font-size-sm)',
              cursor: modelsForDefault.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {modelsForDefault.length === 0 && <option value="">— no models available —</option>}
            {modelsForDefault.map(m => (
              <option key={m.id} value={m.id}>{m.name || m.id}</option>
            ))}
          </select>
        </div>

        {/* Action row: Refresh + Test All */}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={refreshing}
            className="btn-secondary"
            style={{
              padding: '6px 12px',
              fontSize: 'var(--font-size-xs)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh All'}
          </button>
          <button
            type="button"
            onClick={handleTestAll}
            className="btn-primary"
            style={{
              padding: '6px 12px',
              fontSize: 'var(--font-size-xs)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Zap className="w-3 h-3" />
            Test All
          </button>
        </div>
      </div>

      {/* Provider cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {providers.map(p => (
          <ProviderCard
            key={p.id}
            provider={p}
            onKeyChange={handleKeyChange}
            onBaseUrlChange={handleBaseUrlChange}
            onRefreshModels={handleRefreshModels}
            testTrigger={testAllTrigger}
          />
        ))}
      </div>
    </div>
  )
}
