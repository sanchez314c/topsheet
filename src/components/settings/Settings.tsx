import { useState, useEffect, useCallback } from 'react'
import { Settings as SettingsIcon, X, RefreshCw, Check, AlertCircle, Loader2, ChevronDown } from 'lucide-react'

interface AIModel {
  id: string
  name: string
  contextWindow?: number
  maxOutput?: number
}

interface AIProvider {
  id: string
  name: string
  available: boolean
  models: AIModel[]
}

interface SettingsData {
  providerId: string
  modelId: string
  temperature: number
  maxTokens: number
  theme: 'dark' | 'light'
  fontSize: number
  customPromptAddition: string
}

interface SettingsProps {
  isOpen: boolean
  onClose: () => void
}

export function Settings({ isOpen, onClose }: SettingsProps) {
  const [providers, setProviders] = useState<AIProvider[]>([])
  const [settings, setSettings] = useState<SettingsData>({
    providerId: 'zai',
    modelId: 'glm-4.7',
    temperature: 0.7,
    maxTokens: 16000,
    theme: 'dark',
    fontSize: 14,
    customPromptAddition: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [refreshingProvider, setRefreshingProvider] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!window.electronAPI) return

    setLoading(true)
    try {
      const [providersData, settingsData] = await Promise.all([
        window.electronAPI.getProviders(),
        window.electronAPI.getSettings(),
      ])
      setProviders(providersData)
      setSettings(settingsData)
    } catch (error) {
      console.error('Error loading settings:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      loadData()
    }
  }, [isOpen, loadData])

  const handleProviderChange = (providerId: string) => {
    const provider = providers.find(p => p.id === providerId)
    const firstModel = provider?.models[0]?.id || ''
    setSettings(prev => ({
      ...prev,
      providerId,
      modelId: firstModel,
    }))
    setTestResult(null)
  }

  const handleModelChange = (modelId: string) => {
    setSettings(prev => ({ ...prev, modelId }))
    setTestResult(null)
  }

  const handleSave = async () => {
    if (!window.electronAPI) return

    setSaving(true)
    try {
      await window.electronAPI.updateSettings(settings)
      setTestResult({ success: true, message: 'Settings saved!' })
      setTimeout(() => setTestResult(null), 2000)
    } catch (error) {
      setTestResult({ success: false, message: 'Failed to save settings' })
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    if (!window.electronAPI) return

    setTesting(true)
    setTestResult(null)
    try {
      await window.electronAPI.updateSettings(settings)
      const result = await window.electronAPI.testProvider(settings.providerId, settings.modelId)
      setTestResult({
        success: result.success,
        message: result.success
          ? `Connected to ${settings.providerId}/${settings.modelId}`
          : result.error || 'Connection failed',
      })
    } catch (error) {
      setTestResult({ success: false, message: (error as Error).message })
    } finally {
      setTesting(false)
    }
  }

  const handleRefreshModels = async (providerId: string) => {
    if (!window.electronAPI) return

    setRefreshingProvider(providerId)
    try {
      const models = await window.electronAPI.refreshProviderModels(providerId)
      setProviders(prev => prev.map(p =>
        p.id === providerId ? { ...p, models } : p
      ))
    } catch (error) {
      console.error('Error refreshing models:', error)
    } finally {
      setRefreshingProvider(null)
    }
  }

  const currentProvider = providers.find(p => p.id === settings.providerId)
  const availableProviders = providers.filter(p => p.available)

  if (!isOpen) return null

  return (
    <div className="modal-backdrop">
      <div className="modal-dialog" style={{ maxWidth: '640px' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-subtle)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <SettingsIcon className="w-5 h-5" style={{ color: 'var(--accent-teal)' }} />
            <h2 style={{
              fontSize: 'var(--font-size-xl)',
              fontWeight: 600,
              color: 'var(--text-heading)',
              margin: 0,
            }}>
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon"
            style={{ padding: '6px' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div style={{
          padding: '24px',
          overflowY: 'auto',
          maxHeight: 'calc(90vh - 140px)',
        }}>
          {loading ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '48px 0',
            }}>
              <Loader2
                className="w-8 h-8 animate-spin"
                style={{ color: 'var(--accent-teal)' }}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Provider Selection */}
              <div>
                <label
                  htmlFor="provider-select"
                  style={{
                    display: 'block',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    marginBottom: '8px',
                  }}
                >
                  AI Provider
                </label>
                <div style={{ position: 'relative' }}>
                  <select
                    id="provider-select"
                    value={settings.providerId}
                    onChange={(e) => handleProviderChange(e.target.value)}
                    style={{
                      width: '100%',
                      paddingRight: '40px',
                      appearance: 'none' as const,
                    }}
                  >
                    {availableProviders.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name} ({provider.models.length} models)
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-5 h-5"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                </div>
                {providers.filter(p => !p.available).length > 0 && (
                  <p style={{
                    marginTop: '8px',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--text-dim)',
                  }}>
                    Unavailable: {providers.filter(p => !p.available).map(p => p.name).join(', ')} (missing API keys)
                  </p>
                )}
              </div>

              {/* Model Selection */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}>
                  <label
                    htmlFor="model-select"
                    style={{
                      display: 'block',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 500,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Model
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRefreshModels(settings.providerId)}
                    disabled={refreshingProvider === settings.providerId}
                    style={{
                      fontSize: 'var(--font-size-xs)',
                      color: 'var(--accent-teal)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    <RefreshCw className={`w-3 h-3 ${refreshingProvider === settings.providerId ? 'animate-spin' : ''}`} />
                    Refresh models
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <select
                    id="model-select"
                    value={settings.modelId}
                    onChange={(e) => handleModelChange(e.target.value)}
                    style={{
                      width: '100%',
                      paddingRight: '40px',
                      appearance: 'none' as const,
                    }}
                  >
                    {currentProvider?.models.map(model => (
                      <option key={model.id} value={model.id}>
                        {model.name}
                        {model.contextWindow ? ` (${(model.contextWindow / 1000).toFixed(0)}k ctx)` : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="w-5 h-5"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Temperature */}
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}>
                  <label
                    htmlFor="temperature-range"
                    style={{
                      display: 'block',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 500,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Temperature
                  </label>
                  <span style={{
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--text-muted)',
                  }}>
                    {settings.temperature}
                  </span>
                </div>
                <input
                  id="temperature-range"
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={settings.temperature}
                  onChange={(e) => setSettings(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))}
                  style={{ width: '100%' }}
                />
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-dim)',
                  marginTop: '4px',
                }}>
                  <span>Precise</span>
                  <span>Creative</span>
                </div>
              </div>

              {/* Max Tokens */}
              <div>
                <label
                  htmlFor="max-tokens-input"
                  style={{
                    display: 'block',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    marginBottom: '8px',
                  }}
                >
                  Max Output Tokens
                </label>
                <input
                  id="max-tokens-input"
                  type="number"
                  value={settings.maxTokens}
                  onChange={(e) => setSettings(prev => ({ ...prev, maxTokens: parseInt(e.target.value, 10) || 4096 }))}
                  min="1000"
                  max="128000"
                  step="1000"
                  style={{ width: '100%', boxSizing: 'border-box' }}
                />
              </div>

              {/* Custom Prompt Addition */}
              <div>
                <label
                  htmlFor="custom-prompt-input"
                  style={{
                    display: 'block',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    marginBottom: '8px',
                  }}
                >
                  Custom Prompt Addition
                </label>
                <p style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-dim)',
                  marginBottom: '8px',
                  marginTop: 0,
                }}>
                  Add custom instructions to fine-tune how the AI processes transcripts. This text is appended to the system prompt.
                </p>
                <textarea
                  id="custom-prompt-input"
                  value={settings.customPromptAddition}
                  onChange={(e) => setSettings(prev => ({ ...prev, customPromptAddition: e.target.value }))}
                  placeholder="e.g., Focus on action items and decisions. Highlight any mentioned deadlines. Use bullet points for key takeaways."
                  rows={4}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    resize: 'none',
                  }}
                />
              </div>

              {/* Test Result */}
              {testResult && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: 'var(--radius-md)',
                  background: testResult.success
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'rgba(239, 68, 68, 0.08)',
                  border: `1px solid ${testResult.success
                    ? 'rgba(16, 185, 129, 0.2)'
                    : 'rgba(239, 68, 68, 0.2)'}`,
                  color: testResult.success ? 'var(--success)' : 'var(--error)',
                }}>
                  {testResult.success ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <AlertCircle className="w-5 h-5" />
                  )}
                  <span style={{ fontSize: 'var(--font-size-sm)' }}>{testResult.message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 24px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'rgba(255, 255, 255, 0.02)',
        }}>
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || loading}
            className="btn-secondary"
            style={{
              padding: '8px 16px',
              fontSize: 'var(--font-size-sm)',
              opacity: (testing || loading) ? 0.5 : 1,
            }}
          >
            {testing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            Test Connection
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost"
              style={{ padding: '8px 16px', fontSize: 'var(--font-size-sm)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="btn-primary"
              style={{
                padding: '8px 16px',
                fontSize: 'var(--font-size-sm)',
                opacity: (saving || loading) ? 0.5 : 1,
              }}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
