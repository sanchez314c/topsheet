import { useState, useEffect, useCallback } from 'react'
import { X, Server, Info } from 'lucide-react'
import { AIProvidersTab, Provider } from './AIProvidersTab'
import { AIAboutTab } from './AIAboutTab'

type Tab = 'providers' | 'about'

interface AIModalProps {
  isOpen: boolean
  onClose: () => void
  initialTab?: Tab
}

// Universal API Provider Stack v2.0.0-lite
// Two-tab modal: Providers + About. No Parameters tab (that's full /apistack).
export function AIModal({ isOpen, onClose, initialTab = 'providers' }: AIModalProps) {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [providers, setProviders] = useState<Provider[]>([])
  const [defaultProviderId, setDefaultProviderId] = useState<string>('zai')
  const [defaultModelId, setDefaultModelId] = useState<string>('glm-4.7')
  const [loading, setLoading] = useState(false)

  const loadProviders = useCallback(async () => {
    if (!window.electronAPI) return
    setLoading(true)
    try {
      const list = await window.electronAPI.getProviders()
      // Alphabetical by display name
      list.sort((a, b) => a.name.localeCompare(b.name))
      setProviders(list as Provider[])
    } finally {
      setLoading(false)
    }
  }, [])

  const loadSettings = useCallback(async () => {
    if (!window.electronAPI) return
    const s = await window.electronAPI.getSettings()
    if (s.providerId) setDefaultProviderId(s.providerId)
    if (s.modelId) setDefaultModelId(s.modelId)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    loadProviders()
    loadSettings()
    setTab(initialTab)
  }, [isOpen, initialTab, loadProviders, loadSettings])

  async function onDefaultProviderChange(providerId: string) {
    setDefaultProviderId(providerId)
    // Auto-select first model for new provider if current model isn't in new list
    const newProvider = providers.find(p => p.id === providerId)
    const hasCurrentModel = newProvider?.models.some(m => m.id === defaultModelId)
    const nextModel = hasCurrentModel ? defaultModelId : newProvider?.models[0]?.id ?? defaultModelId
    setDefaultModelId(nextModel)
    await window.electronAPI?.updateSettings({ providerId, modelId: nextModel })
  }

  async function onDefaultModelChange(modelId: string) {
    setDefaultModelId(modelId)
    await window.electronAPI?.updateSettings({ modelId })
  }

  // ESC close
  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="modal-backdrop animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="AI Provider Settings"
    >
      <div
        className="modal-dialog animated"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '760px',
          maxWidth: 'calc(100vw - 80px)',
          height: '80vh',
          maxHeight: '760px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              background: 'var(--accent-teal-dim)',
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Server className="w-5 h-5" style={{ color: 'var(--accent-teal)' }} />
            </div>
            <h2 style={{
              margin: 0,
              fontSize: 'var(--font-size-lg)',
              fontWeight: 600,
              color: 'var(--text-heading)',
            }}>
              AI Providers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            title="Close"
            style={{ width: '32px', height: '32px' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switcher */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '0 20px',
        }}>
          <TabButton active={tab === 'providers'} onClick={() => setTab('providers')} icon={<Server className="w-4 h-4" />} label="Providers" />
          <TabButton active={tab === 'about'} onClick={() => setTab('about')} icon={<Info className="w-4 h-4" />} label="About" />
        </div>

        {/* Tab content */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px',
        }}>
          {loading && tab === 'providers' ? (
            <div style={{
              textAlign: 'center',
              padding: '48px 0',
              color: 'var(--text-muted)',
              fontSize: 'var(--font-size-sm)',
            }}>
              Loading providers…
            </div>
          ) : tab === 'providers' ? (
            <AIProvidersTab
              providers={providers}
              defaultProviderId={defaultProviderId}
              defaultModelId={defaultModelId}
              onDefaultProviderChange={onDefaultProviderChange}
              onDefaultModelChange={onDefaultModelChange}
              onRefreshAll={loadProviders}
              onProviderUpdate={loadProviders}
            />
          ) : (
            <AIAboutTab />
          )}
        </div>
      </div>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '12px 16px',
        background: 'transparent',
        border: 'none',
        borderBottom: active ? '2px solid var(--accent-teal)' : '2px solid transparent',
        color: active ? 'var(--accent-teal)' : 'var(--text-secondary)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: 'var(--font-size-sm)',
        fontWeight: active ? 600 : 500,
        transition: 'var(--transition-fast)',
        marginBottom: '-1px',
      }}
    >
      {icon}
      {label}
    </button>
  )
}
