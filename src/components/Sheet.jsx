import { useEffect } from 'react'
import { T } from '../lib/tokens'

export default function Sheet({ open, onClose, title, children, fullHeight = false }) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(25,31,40,0.45)' }}
      />
      <div style={{
        position: 'relative',
        width: '100%',
        maxWidth: 480,
        background: T.white,
        borderRadius: '20px 20px 0 0',
        maxHeight: fullHeight ? '92vh' : '75vh',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideUp 0.22s ease',
      }}>
        <style>{`@keyframes slideUp { from { transform: translateY(60px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }`}</style>

        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: T.divider }} />
        </div>

        {/* Header */}
        {title && (
          <div style={{ padding: '4px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 17, fontWeight: 700, color: T.primary }}>{title}</span>
            <button onClick={onClose} style={{ fontSize: 22, color: T.tertiary, lineHeight: 1 }}>✕</button>
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
