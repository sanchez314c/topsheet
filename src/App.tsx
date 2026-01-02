import { useState, useEffect } from 'react'
import {
  Upload, BarChart3, Sparkles, FileText, Loader2, X,
  Settings as SettingsIcon, Download, FileDown, Copy, Check,
  Printer, History, ChevronDown, ChevronRight,
  Columns, Trash2, RotateCcw, Info
} from 'lucide-react'
import { Settings } from './components/settings/Settings'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface TranscriptResult {
  filename: string
  topsheet: string
  transcript?: string
  processedAt: string
  provider: string
  model: string
  tokens?: {
    input: number
    output: number
  }
}

interface HistoryItem {
  id: string
  filename: string
  transcript: string
  topsheet: string
  processedAt: string
  provider: string
  model: string
}

// Collapsible Section Component
function CollapsibleSection({ title, children, defaultOpen = false }: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div style={{ borderBottom: '1px solid var(--border-subtle)' }} className="last:border-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="collapsible-header"
      >
        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        {title}
      </button>
      {isOpen && <div className="pb-4">{children}</div>}
    </div>
  )
}

// Parse markdown into collapsible sections
function parseIntoSections(markdown: string): { title: string; content: string }[] {
  const sections: { title: string; content: string }[] = []
  const lines = markdown.split('\n')
  let currentTitle = ''
  let currentContent: string[] = []

  for (const line of lines) {
    const headerMatch = line.match(/^#{2,3}\s+(.+)$/)
    if (headerMatch) {
      if (currentTitle || currentContent.length) {
        sections.push({ title: currentTitle || 'Overview', content: currentContent.join('\n') })
      }
      currentTitle = headerMatch[1]
      currentContent = []
    } else {
      currentContent.push(line)
    }
  }

  if (currentTitle || currentContent.length) {
    sections.push({ title: currentTitle || 'Overview', content: currentContent.join('\n') })
  }

  return sections
}

function App() {
  const [version, setVersion] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TranscriptResult | null>(null)
  const [transcriptCount, setTranscriptCount] = useState(0)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [fontSize, setFontSize] = useState(14)
  const [splitView, setSplitView] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [aboutOpen, setAboutOpen] = useState(false)

  // Load settings
  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getVersion().then(setVersion).catch(console.error)
      window.electronAPI.getSettings().then((settings) => {
        setFontSize(settings.fontSize || 14)
      }).catch(console.error)
      window.electronAPI.getHistory().then(setHistory).catch(console.error)
    }
  }, [])

  const handleUploadClick = async () => {
    if (!window.electronAPI) {
      setError('Electron API not available. Are you running in the Electron app?')
      return
    }

    try {
      setError(null)
      setIsLoading(true)

      const filePath = await window.electronAPI.selectFile()

      if (!filePath) {
        setIsLoading(false)
        return
      }

      const content = await window.electronAPI.readFile(filePath)
      const filename = filePath.split('/').pop() || filePath.split('\\').pop() || 'transcript'

      const processedResult = await window.electronAPI.processTranscript(content, filename)

      const resultWithTranscript = {
        ...processedResult,
        transcript: content,
      }

      setResult(resultWithTranscript)
      setTranscriptCount(prev => prev + 1)

      const historyItem: HistoryItem = {
        id: Date.now().toString(),
        filename,
        transcript: content,
        topsheet: processedResult.topsheet,
        processedAt: processedResult.processedAt,
        provider: processedResult.provider,
        model: processedResult.model,
      }
      await window.electronAPI.saveHistory(historyItem)
      setHistory(prev => [historyItem, ...prev])

    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : 'Failed to process transcript')
    } finally {
      setIsLoading(false)
    }
  }

  const clearResult = () => {
    setResult(null)
    setError(null)
    setSplitView(false)
  }

  const handleCopyToClipboard = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.topsheet)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Failed to copy to clipboard')
    }
  }

  const handlePrint = async () => {
    if (window.electronAPI) {
      await window.electronAPI.print()
    } else {
      window.print()
    }
  }

  const handleExportMd = async () => {
    if (!window.electronAPI || !result) return
    try {
      const defaultName = result.filename.replace(/\.(txt|md)$/, '') + '-topsheet.md'
      const savedPath = await window.electronAPI.saveFile(defaultName, result.topsheet)
      if (savedPath) {
        setError(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export markdown')
    }
  }

  const handleExportPdf = async () => {
    if (!window.electronAPI || !result) return
    try {
      const defaultName = result.filename.replace(/\.(txt|md)$/, '') + '-topsheet'
      const savedPath = await window.electronAPI.exportPdf(defaultName, result.topsheet)
      if (savedPath) {
        setError(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PDF')
    }
  }

  const loadFromHistory = async (item: HistoryItem) => {
    setResult({
      filename: item.filename,
      topsheet: item.topsheet,
      transcript: item.transcript,
      processedAt: item.processedAt,
      provider: item.provider,
      model: item.model,
    })
    setHistoryOpen(false)
  }

  const deleteFromHistory = async (id: string) => {
    if (window.electronAPI) {
      await window.electronAPI.deleteHistory(id)
      setHistory(prev => prev.filter(h => h.id !== id))
    }
  }

  const sections = result ? parseIntoSections(result.topsheet) : []

  return (
    <div className="app-container">
      {/* ── Unified Title Bar ── */}
      <div className="title-bar print:hidden">
        <div className="title-bar-left">
          <div className="title-bar-icon">
            <img src="/icon-titlebar.png" alt="" draggable={false} style={{ height: '18px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <h1 className="title-bar-name">TopSheet</h1>
          <span className="title-bar-subtitle">Chat Intelligence Platform</span>
        </div>
        <div className="title-bar-right">
          {/* History Button */}
          <button
            type="button"
            onClick={() => setHistoryOpen(!historyOpen)}
            className="title-bar-btn"
            title="History"
            style={{ position: 'relative', marginRight: '6px' }}
          >
            <History className="w-4 h-4" />
            {history.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '-3px',
                right: '-3px',
                width: '14px',
                height: '14px',
                background: 'var(--accent-teal)',
                borderRadius: '50%',
                fontSize: '9px',
                color: 'var(--text-inverse)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
              }}>
                {history.length > 9 ? '9+' : history.length}
              </span>
            )}
          </button>

          {/* FLAT action icons — About (ⓘ) and Settings (⚙), gap: 2px, margin-right: 10px */}
          <div className="title-bar-actions">
            <button
              type="button"
              className="title-bar-action about-action"
              title="About"
              onClick={() => setAboutOpen(true)}
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="title-bar-action"
              title="Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <SettingsIcon className="w-4 h-4" />
            </button>
          </div>

          {/* CIRCULAR window controls — Min, Max, Close */}
          <div className="title-bar-controls">
            <button
              className="window-ctrl-btn"
              title="Minimize"
              onClick={() => window.electronAPI?.minimizeWindow()}
            >
              &#x2500;
            </button>
            <button
              className="window-ctrl-btn"
              title="Maximize"
              onClick={() => window.electronAPI?.maximizeWindow()}
            >
              &#x25A1;
            </button>
            <button
              className="window-ctrl-btn window-close-btn"
              title="Close"
              onClick={() => {
                if (window.electronAPI?.closeWindow) window.electronAPI.closeWindow()
                else window.close()
              }}
            >
              &#x2715;
            </button>
          </div>
        </div>
      </div>

      {/* ── History Panel ── */}
      {historyOpen && (
        <div className="history-panel animate-slide-in-right">
          <div style={{
            padding: '16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <h3 style={{
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--text-heading)',
              margin: 0,
              fontSize: 'var(--font-size-md)',
            }}>
              <History className="w-5 h-5" style={{ color: 'var(--accent-teal)' }} />
              History
            </h3>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="btn-icon"
              style={{ padding: '4px' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {history.length === 0 ? (
              <p style={{
                textAlign: 'center',
                padding: '32px 0',
                color: 'var(--text-dim)',
                fontSize: 'var(--font-size-sm)',
              }}>
                No history yet
              </p>
            ) : (
              history.map(item => (
                <div
                  key={item.id}
                  className="glass-panel"
                  style={{
                    marginBottom: '8px',
                    cursor: 'pointer',
                    transition: 'all 150ms ease',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-light)'
                    ;(e.currentTarget as HTMLElement).style.background = 'var(--glass-bg-medium)'
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--glass-border)'
                    ;(e.currentTarget as HTMLElement).style.background = 'var(--glass-bg)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div onClick={() => loadFromHistory(item)} style={{ flex: 1 }}>
                      <p style={{
                        fontWeight: 500,
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        margin: '0 0 4px 0',
                      }}>
                        {item.filename}
                      </p>
                      <p style={{
                        fontSize: 'var(--font-size-xs)',
                        color: 'var(--text-muted)',
                        margin: 0,
                      }}>
                        {new Date(item.processedAt).toLocaleDateString()} - {item.provider}/{item.model}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); deleteFromHistory(item.id) }}
                      style={{
                        padding: '4px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-muted)',
                        borderRadius: 'var(--radius-sm)',
                        transition: 'all 150ms ease',
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLElement).style.color = 'var(--error)'
                        ;(e.currentTarget as HTMLElement).style.background = 'rgba(239, 68, 68, 0.1)'
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
                        ;(e.currentTarget as HTMLElement).style.background = 'transparent'
                      }}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── Main Content ── */}
      <main style={{
        flex: 1,
        overflowY: 'auto',
        padding: '24px 32px 32px',
      }}>
        {/* Error Display */}
        {error && (
          <div className="error-banner print:hidden" style={{ marginBottom: '24px' }}>
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--error)',
                padding: '4px',
              }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Result Display */}
        {result ? (
          <div className="animate-fade-in">
            {/* Result Header */}
            <div className="print:hidden" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '24px',
              flexWrap: 'wrap',
              gap: '12px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <FileText className="w-6 h-6" style={{ color: 'var(--accent-teal)' }} />
                <div>
                  <h2 style={{
                    fontSize: 'var(--font-size-2xl)',
                    fontWeight: 700,
                    color: 'var(--text-heading)',
                    margin: 0,
                  }}>
                    {result.filename}
                  </h2>
                  {result.provider && result.model && (
                    <p style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--text-muted)',
                      margin: '2px 0 0 0',
                    }}>
                      Processed with {result.provider}/{result.model}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Font Size Adjuster */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginRight: '8px' }}>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-dim)' }}>A</span>
                  <input
                    type="range"
                    min="12"
                    max="24"
                    value={fontSize}
                    onChange={(e) => {
                      const newSize = parseInt(e.target.value, 10)
                      setFontSize(newSize)
                      window.electronAPI?.updateSettings({ fontSize: newSize })
                    }}
                    style={{ width: '80px' }}
                    title={`Font size: ${fontSize}px`}
                  />
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-dim)' }}>A</span>
                </div>

                {/* Split View Toggle */}
                {result.transcript && (
                  <button
                    type="button"
                    onClick={() => setSplitView(!splitView)}
                    className={`btn-icon ${splitView ? 'active' : ''}`}
                    title="Split View"
                  >
                    <Columns className="w-4 h-4" />
                  </button>
                )}

                {/* Copy Button */}
                <button
                  type="button"
                  onClick={handleCopyToClipboard}
                  className="btn-icon"
                  style={copied ? {
                    background: 'var(--accent-teal-dim)',
                    borderColor: 'var(--border-glow)',
                    color: 'var(--accent-teal)',
                  } : {}}
                  title={copied ? 'Copied!' : 'Copy to Clipboard'}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>

                {/* Print Button */}
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-icon"
                  title="Print"
                >
                  <Printer className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleExportMd}
                  className="btn-primary"
                  style={{
                    padding: '8px 16px',
                    fontSize: 'var(--font-size-sm)',
                    background: 'linear-gradient(135deg, var(--success), var(--accent-teal))',
                  }}
                  title="Export as Markdown"
                >
                  <Download className="w-4 h-4" />
                  MD
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="btn-primary"
                  style={{
                    padding: '8px 16px',
                    fontSize: 'var(--font-size-sm)',
                    background: 'linear-gradient(135deg, var(--accent-purple), var(--accent-blue))',
                  }}
                  title="Export as PDF"
                >
                  <FileDown className="w-4 h-4" />
                  PDF
                </button>
                <button
                  type="button"
                  onClick={clearResult}
                  className="btn-secondary"
                  style={{ padding: '8px 16px', fontSize: 'var(--font-size-sm)' }}
                >
                  <RotateCcw className="w-4 h-4" />
                  New
                </button>
              </div>
            </div>

            {result.tokens && (
              <div className="print:hidden" style={{
                marginBottom: '16px',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--text-muted)',
              }}>
                Tokens: {result.tokens.input.toLocaleString()} input / {result.tokens.output.toLocaleString()} output
              </div>
            )}

            {/* Content Display */}
            <div style={{
              display: 'flex',
              gap: '24px',
              flexDirection: splitView ? 'row' : 'column',
            }}>
              {/* Original Transcript (Split View) */}
              {splitView && result.transcript && (
                <div className="glass-card" style={{ flex: 1, maxHeight: '700px', overflowY: 'auto' }}>
                  <h3 style={{
                    fontWeight: 600,
                    marginBottom: '16px',
                    color: 'var(--accent-blue)',
                    fontSize: 'var(--font-size-md)',
                  }}>
                    Original Transcript
                  </h3>
                  <pre
                    style={{
                      whiteSpace: 'pre-wrap',
                      fontFamily: "'JetBrains Mono', monospace",
                      color: 'var(--text-secondary)',
                      fontSize: `${fontSize}px`,
                      margin: 0,
                    }}
                  >
                    {result.transcript}
                  </pre>
                </div>
              )}

              {/* Topsheet with Collapsible Sections */}
              <div className="glass-card" style={{ flex: 1, maxHeight: '700px', overflowY: 'auto' }}>
                {splitView && (
                  <h3 style={{
                    fontWeight: 600,
                    marginBottom: '16px',
                    color: 'var(--accent-purple)',
                    fontSize: 'var(--font-size-md)',
                  }}>
                    TopSheet
                  </h3>
                )}

                {sections.length > 1 ? (
                  <div style={{ fontSize: `${fontSize}px` }}>
                    {sections.map((section, idx) => (
                      <CollapsibleSection
                        key={idx}
                        title={section.title}
                        defaultOpen={idx < 3}
                      >
                        <div className="prose prose-sm max-w-none prose-invert">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {section.content}
                          </ReactMarkdown>
                        </div>
                      </CollapsibleSection>
                    ))}
                  </div>
                ) : (
                  <div
                    className="prose prose-sm max-w-none prose-invert"
                    style={{ fontSize: `${fontSize}px` }}
                  >
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {result.topsheet}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Welcome Section */}
            <div className="animate-fade-in" style={{ textAlign: 'center', marginBottom: '48px' }}>
              <h2 style={{
                fontSize: 'var(--font-size-3xl)',
                fontWeight: 700,
                marginBottom: '16px',
                background: 'var(--gradient-header)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                Transform Conversations into Intelligence
              </h2>
              <p style={{
                fontSize: 'var(--font-size-xl)',
                maxWidth: '640px',
                margin: '0 auto',
                color: 'var(--text-secondary)',
              }}>
                Analyze chat transcripts, track patterns across conversations,
                and discover actionable business opportunities.
              </p>
            </div>

            {/* Feature Cards */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '24px',
              marginBottom: '48px',
            }}>
              {/* Upload Card */}
              <div className="glass-card-hero" style={{ padding: '32px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: 'var(--accent-teal-dim)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}>
                  <Upload className="w-6 h-6" style={{ color: 'var(--accent-teal)' }} />
                </div>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 600,
                  marginBottom: '8px',
                  color: 'var(--text-heading)',
                }}>
                  Upload & Process
                </h3>
                <p style={{
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--text-secondary)',
                  margin: 0,
                  lineHeight: 1.6,
                }}>
                  Drag and drop chat transcripts. AI automatically extracts insights, topics, and opportunities.
                </p>
              </div>

              {/* Analyze Card */}
              <div className="glass-card-hero" style={{ padding: '32px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: 'var(--accent-purple-dim)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}>
                  <BarChart3 className="w-6 h-6" style={{ color: 'var(--accent-purple)' }} />
                </div>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 600,
                  marginBottom: '8px',
                  color: 'var(--text-heading)',
                }}>
                  Track Patterns
                </h3>
                <p style={{
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--text-secondary)',
                  margin: 0,
                  lineHeight: 1.6,
                }}>
                  Watch concepts evolve across conversations. Visualize timelines and knowledge graphs.
                </p>
              </div>

              {/* Synthesize Card */}
              <div className="glass-card-hero" style={{ padding: '32px' }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: 'var(--accent-blue-dim)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}>
                  <Sparkles className="w-6 h-6" style={{ color: 'var(--accent-blue)' }} />
                </div>
                <h3 style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 600,
                  marginBottom: '8px',
                  color: 'var(--text-heading)',
                }}>
                  Find Opportunities
                </h3>
                <p style={{
                  fontSize: 'var(--font-size-sm)',
                  color: 'var(--text-secondary)',
                  margin: 0,
                  lineHeight: 1.6,
                }}>
                  AI identifies business ideas, technical wins, and actionable next steps from your chats.
                </p>
              </div>
            </div>

            {/* CTA Button */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={handleUploadClick}
                disabled={isLoading}
                className="btn-primary"
                style={{
                  padding: '16px 32px',
                  fontSize: 'var(--font-size-md)',
                  borderRadius: 'var(--radius-lg)',
                }}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5" />
                    <span>Upload Your First Transcript</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}

        {/* Quick Stats */}
        <div className="print:hidden" style={{
          marginTop: '48px',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '24px',
        }}>
          <div className="glass-card" style={{ textAlign: 'center', padding: '24px' }}>
            <div style={{
              fontSize: 'var(--font-size-3xl)',
              fontWeight: 700,
              color: 'var(--accent-teal)',
              marginBottom: '8px',
            }}>
              {transcriptCount}
            </div>
            <div style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--text-muted)',
            }}>
              Transcripts Processed
            </div>
          </div>
          <div className="glass-card" style={{ textAlign: 'center', padding: '24px' }}>
            <div style={{
              fontSize: 'var(--font-size-3xl)',
              fontWeight: 700,
              color: 'var(--accent-purple)',
              marginBottom: '8px',
            }}>
              {history.length}
            </div>
            <div style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--text-muted)',
            }}>
              In History
            </div>
          </div>
          <div className="glass-card" style={{ textAlign: 'center', padding: '24px' }}>
            <div style={{
              fontSize: 'var(--font-size-3xl)',
              fontWeight: 700,
              color: 'var(--accent-blue)',
              marginBottom: '8px',
            }}>
              0
            </div>
            <div style={{
              fontSize: 'var(--font-size-sm)',
              color: 'var(--text-muted)',
            }}>
              Opportunities Found
            </div>
          </div>
        </div>
      </main>

      {/* ── Status Bar ── */}
      <div className="status-bar print:hidden">
        <div className="status-bar-left">
          <div className={`status-dot ${isLoading ? 'processing' : 'idle'}`} style={{
            width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0,
            background: isLoading ? 'var(--warning)' : (result ? 'var(--success)' : 'var(--status-offline)'),
            boxShadow: isLoading ? '0 0 8px var(--warning)' : (result ? '0 0 8px var(--success)' : 'none'),
          }} />
          <span>{isLoading ? 'Processing...' : (result ? 'Ready' : 'Idle')}</span>
          <span className="status-bar-divider">|</span>
          <span>{transcriptCount} processed</span>
          {history.length > 0 && (
            <>
              <span className="status-bar-divider">|</span>
              <span>{history.length} in history</span>
            </>
          )}
        </div>
        <div className="status-bar-right">
          <span className="app-version">v{version || '1.0.0'}</span>
        </div>
      </div>

      {/* Settings Modal */}
      <Settings isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* About Modal */}
      {aboutOpen && (
        <div
          className="modal-backdrop animate-fade-in"
          onClick={() => setAboutOpen(false)}
          onKeyDown={(e) => { if (e.key === 'Escape') setAboutOpen(false) }}
        >
          <div
            className="about-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="about-modal-close"
              onClick={() => setAboutOpen(false)}
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="about-modal-content">
              <img
                src="/icon-titlebar.png"
                alt="TopSheet"
                draggable={false}
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '12px',
                  objectFit: 'contain',
                  marginBottom: '8px',
                }}
              />
              <h2 className="about-title">TopSheet</h2>
              <span className="about-version">v{version || '1.0.0'}</span>
              <p className="about-desc">Chat transcript intelligence platform — Transform scattered conversations into actionable insights</p>
              <p className="about-license">MIT License | Jason Paul Michaels</p>
              <button
                className="about-github-badge"
                onClick={() => {
                  window.electronAPI?.openExternal('https://github.com/sanchez314c/transcript-topsheet')
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
                </svg>
                GitHub
              </button>
              <a className="about-email" href="mailto:software@jasonpaulmichaels.co">
                software@jasonpaulmichaels.co
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
