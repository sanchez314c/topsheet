import { Cpu } from 'lucide-react'

interface AIModalButtonProps {
  onClick: () => void
  hasNoKeys?: boolean  // Optional red dot when no provider keys configured (first-run)
}

// Universal API Provider Stack v2.0.0-lite — Title bar AI Modal trigger.
// AI chip glyph (Cpu), consistent across all User's apps.
export function AIModalButton({ onClick, hasNoKeys }: AIModalButtonProps) {
  return (
    <button
      type="button"
      className="title-bar-action"
      title="AI Providers"
      onClick={onClick}
      style={{ position: 'relative' }}
    >
      <Cpu className="w-4 h-4" />
      {hasNoKeys && (
        <span style={{
          position: 'absolute',
          top: '2px',
          right: '2px',
          width: '6px',
          height: '6px',
          background: 'var(--warning)',
          borderRadius: '50%',
          boxShadow: '0 0 4px var(--warning)',
        }} />
      )}
    </button>
  )
}
