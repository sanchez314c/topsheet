import { useState, useEffect, useCallback } from 'react'
import { Settings as SettingsIcon, X, Check, Loader2 } from 'lucide-react'

interface SettingsProps {
  isOpen: boolean
  onClose: () => void
}

// App-only settings — no AI config here.
// Provider keys, model selection, and parameters all live in the AI Modal
// (see src/components/ai/AIModal.tsx). Kept in sync with Universal API Provider
// Stack v2.0.0-lite: the AI Modal is the single source of truth for AI config.
export function Settings({ isOpen, onClose }: SettingsProps) {
  const [customPromptAddition, setCustomPromptAddition] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string>('')

  const loadData = useCallback(async () => {
    if (!window.electronAPI) return
    setLoading(true)
    try {
      const s = await window.electronAPI.getSettings()
      setCustomPromptAddition(s.customPromptAddition ?? '')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (isOpen) loadData()
  }, [isOpen, loadData])

  async function handleSave() {
    if (!window.electronAPI) return
    setSaving(true)
    try {
      await window.electronAPI.updateSettings({ customPromptAddition })
      setStatus('Saved')
      setTimeout(() => setStatus(''), 1500)
    } catch (err) {
      setStatus(`Failed: ${(err as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-backdrop animate-fade-in" onClick={onClose}>
      <div
        className="modal-dialog animated"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '560px' }}
      >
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
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent-teal)' }} />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Custom Prompt Addition */}
              <div>
                <label
                  htmlFor="custom-prompt-input"
                  style={{
                    display: 'block',
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    marginBottom: '6px',
                  }}
                >
                  Custom Prompt Addition
                </label>
                <p style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-dim)',
                  marginTop: 0,
                  marginBottom: '8px',
                }}>
                  Extra instructions appended to the system prompt when extracting insights. Leave blank for default behavior.
                </p>
                <textarea
                  id="custom-prompt-input"
                  value={customPromptAddition}
                  onChange={(e) => setCustomPromptAddition(e.target.value)}
                  placeholder="e.g., Focus on action items and decisions. Highlight deadlines. Use bullet points for takeaways."
                  rows={6}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                    fontSize: 'var(--font-size-sm)',
                    fontFamily: 'inherit',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-input)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '10px 12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <p style={{
                  fontSize: 'var(--font-size-xs)',
                  color: 'var(--text-dim)',
                  margin: '6px 0 0 0',
                  textAlign: 'right',
                }}>
                  {customPromptAddition.length} / 4096
                </p>
              </div>

              {/* Pointer to AI Modal */}
              <div style={{
                padding: '12px 14px',
                background: 'var(--accent-teal-dim)',
                border: '1px solid var(--border-glow)',
                borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--font-size-xs)',
                color: 'var(--accent-teal)',
              }}>
                <strong>Provider keys, models, and connection tests</strong> now live in the{' '}
                <strong>AI Providers</strong> modal (brain icon in the title bar).
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
          padding: '16px 24px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'rgba(255, 255, 255, 0.02)',
        }}>
          {status && (
            <span style={{
              fontSize: 'var(--font-size-xs)',
              color: status.startsWith('Failed') ? 'var(--error)' : 'var(--success)',
              marginRight: 'auto',
            }}>
              {status}
            </span>
          )}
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
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
