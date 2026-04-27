import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'

export default function CellManagePage() {
  const { cell, profile, refreshProfile } = useAuth()
  const [cellName, setCellName] = useState(cell?.name ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const canManage = profile?.role === 'celleader' || profile?.role === 'superadmin'

  if (!canManage) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
        <p style={{ color: T.secondary, fontSize: 14 }}>셀장 이상 권한이 필요합니다.</p>
      </div>
    )
  }

  if (!cell) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>
        소속된 셀이 없습니다.
      </div>
    )
  }

  const saveCellName = async () => {
    if (!cellName.trim() || cellName === cell.name) return
    setSaving(true)
    setError('')
    const { error: err } = await supabase
      .from('cells')
      .update({ name: cellName.trim() })
      .eq('id', cell.id)
    setSaving(false)
    if (err) { setError(err.message); return }
    setSaved(true)
    await refreshProfile()
    setTimeout(() => setSaved(false), 2500)
  }

  const copyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(cell.invite_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert(`초대 코드: ${cell.invite_code}`)
    }
  }

  return (
    <div style={{ padding: '16px', background: T.bg, minHeight: '100%' }}>
      <h2 style={{ fontSize: 18, fontWeight: 800, color: T.primary, marginBottom: 16 }}>⚙️ 셀 관리</h2>

      {/* Cell name */}
      <Section title="셀 이름">
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={cellName}
            onChange={e => setCellName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && saveCellName()}
            placeholder="셀 이름"
            style={{
              flex: 1, padding: '12px 14px',
              background: T.inputBg, border: 'none', outline: 'none',
              borderRadius: T.r.input, fontSize: 15, color: T.primary,
            }}
          />
          <button
            onClick={saveCellName}
            disabled={saving || !cellName.trim() || cellName === cell.name}
            style={{
              padding: '12px 18px',
              background: cellName.trim() && cellName !== cell.name ? T.blue : T.tertiary,
              color: T.white, borderRadius: T.r.btn,
              fontSize: 14, fontWeight: 700, flexShrink: 0,
            }}
          >
            {saving ? '…' : saved ? '✓' : '저장'}
          </button>
        </div>
        {error && <p style={{ fontSize: 12, color: T.red, marginTop: 6 }}>{error}</p>}
        {saved && <p style={{ fontSize: 12, color: T.green, marginTop: 6 }}>✓ 저장되었습니다</p>}
      </Section>

      {/* Invite code */}
      <Section title="초대 코드">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            flex: 1, padding: '12px 14px',
            background: T.inputBg, borderRadius: T.r.input,
            fontSize: 20, fontWeight: 800, color: T.primary,
            letterSpacing: '6px', textAlign: 'center',
          }}>
            {cell.invite_code}
          </div>
          <button
            onClick={copyInviteCode}
            style={{
              padding: '12px 18px',
              background: copied ? T.green : T.blue,
              color: T.white, borderRadius: T.r.btn,
              fontSize: 14, fontWeight: 700, flexShrink: 0,
              transition: 'background 0.2s',
            }}
          >
            {copied ? '복사됨 ✓' : '복사'}
          </button>
        </div>
        <p style={{ fontSize: 12, color: T.secondary, marginTop: 8 }}>
          이 코드를 새 멤버에게 전달해 셀에 초대하세요.
        </p>
      </Section>

      {/* Cell info */}
      <Section title="셀 정보">
        <InfoRow label="셀 ID" value={cell.id} mono />
        <InfoRow label="생성일" value={new Date(cell.created_at).toLocaleDateString('ko-KR')} />
      </Section>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <p style={{ fontSize: 13, fontWeight: 600, color: T.secondary, marginBottom: 8 }}>{title}</p>
      <div style={{ background: T.white, borderRadius: T.r.card, padding: 16, boxShadow: T.shadow.card }}>
        {children}
      </div>
    </div>
  )
}

function InfoRow({ label, value, mono }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
      <span style={{ fontSize: 13, color: T.secondary }}>{label}</span>
      <span style={{ fontSize: 12, color: T.primary, fontFamily: mono ? 'monospace' : 'inherit', maxWidth: '60%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {value}
      </span>
    </div>
  )
}
