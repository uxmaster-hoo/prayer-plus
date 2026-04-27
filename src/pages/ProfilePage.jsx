import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'
import Avatar from '../components/Avatar'

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, profile, cell, signOut, refreshProfile } = useAuth()

  const [name, setName] = useState(profile?.name ?? '')
  const [nameSaving, setNameSaving] = useState(false)
  const [nameSaved, setNameSaved] = useState(false)

  const [cellName, setCellName] = useState(cell?.name ?? '')
  const [cellSaving, setCellSaving] = useState(false)
  const [cellSaved, setCellSaved] = useState(false)
  const [copied, setCopied] = useState(false)

  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  const canManage = profile?.role === 'celleader' || profile?.role === 'superadmin'
  const roleLabel = { superadmin: '슈퍼관리자', celleader: '셀장', member: '멤버' }

  const saveName = async () => {
    if (!name.trim() || name === profile?.name) return
    setNameSaving(true)
    setError('')
    const { error: err } = await supabase.from('profiles').update({ name: name.trim() }).eq('id', user.id)
    setNameSaving(false)
    if (err) { setError(err.message); return }
    await refreshProfile()
    setNameSaved(true)
    setTimeout(() => setNameSaved(false), 2500)
  }

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { setError('파일 크기는 5MB 이하여야 합니다.'); return }
    setUploading(true)
    setError('')
    const ext = file.name.split('.').pop()
    const path = `${user.id}/avatar.${ext}`
    const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (uploadErr) { setError(uploadErr.message); setUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    await supabase.from('profiles').update({ photo_url: `${publicUrl}?t=${Date.now()}` }).eq('id', user.id)
    await refreshProfile()
    setUploading(false)
  }

  const saveCellName = async () => {
    if (!cellName.trim() || cellName === cell?.name) return
    setCellSaving(true)
    const { error: err } = await supabase.from('cells').update({ name: cellName.trim() }).eq('id', cell.id)
    setCellSaving(false)
    if (err) { setError(err.message); return }
    await refreshProfile()
    setCellSaved(true)
    setTimeout(() => setCellSaved(false), 2500)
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

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div style={{ background: T.bg, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{
        background: T.white, borderBottom: `1px solid ${T.divider}`,
        padding: '0 20px', height: 56,
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <button onClick={() => navigate(-1)} style={{ fontSize: 22, color: T.primary }}>←</button>
        <span style={{ fontSize: 17, fontWeight: 700, color: T.primary }}>프로필</span>
      </div>

      {/* Avatar section */}
      <div style={{
        background: T.white,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '32px 24px 24px',
      }}>
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <Avatar name={profile?.name} photoUrl={profile?.photo_url} size={80} />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            style={{
              position: 'absolute', bottom: -2, right: -2,
              width: 26, height: 26, borderRadius: '50%',
              background: T.blue, color: T.white, fontSize: 13,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            }}
          >
            {uploading ? '…' : '✎'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" onChange={uploadPhoto} style={{ display: 'none' }} />
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, color: T.primary }}>{profile?.name}</div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
          {cell && <span style={{ fontSize: 13, color: T.secondary }}>{cell.name}</span>}
          {profile?.role && (
            <span style={{
              fontSize: 11, fontWeight: 700, color: T.blue,
              background: T.blueLight, padding: '2px 8px', borderRadius: 10,
            }}>
              {roleLabel[profile.role] ?? profile.role}
            </span>
          )}
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        {/* 이름 수정 */}
        <Section title="이름 수정">
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveName()}
              placeholder="이름"
              style={{
                flex: 1, padding: '12px 14px',
                background: T.inputBg, border: 'none', outline: 'none',
                borderRadius: T.r.input, fontSize: 15, color: T.primary,
              }}
            />
            <button
              onClick={saveName}
              disabled={nameSaving || !name.trim() || name === profile?.name}
              style={{
                padding: '12px 18px',
                background: name.trim() && name !== profile?.name ? T.blue : T.tertiary,
                color: T.white, borderRadius: T.r.btn, fontSize: 14, fontWeight: 700,
              }}
            >
              {nameSaving ? '…' : nameSaved ? '✓' : '저장'}
            </button>
          </div>
          {nameSaved && <p style={{ fontSize: 12, color: T.green, marginTop: 6 }}>✓ 저장되었습니다</p>}
        </Section>

        {/* 계정 정보 */}
        <Section title="계정 정보">
          <InfoRow label="이메일" value={profile?.email ?? user?.email} />
          <InfoRow label="가입일" value={user?.created_at ? new Date(user.created_at).toLocaleDateString('ko-KR') : '-'} />
        </Section>

        {/* 말씀 기록 — 모든 멤버 */}
        <Section title="말씀 기록">
          <button
            onClick={() => canManage ? navigate('/bible-manage') : navigate(`/bible-manage/${user.id}`)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', background: 'none', padding: '2px 0', cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: 15, fontWeight: 600, color: T.primary }}>
              {canManage ? '멤버별 말씀 기록 보기' : '내 말씀 기록 보기'}
            </span>
            <span style={{ fontSize: 20, color: T.tertiary }}>›</span>
          </button>
        </Section>

        {/* 셀 관리 — celleader/superadmin 전용 */}
        {canManage && cell && (
          <>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              margin: '8px 0 12px',
            }}>
              <div style={{ flex: 1, height: 1, background: T.divider }} />
              <span style={{ fontSize: 12, color: T.tertiary, fontWeight: 600 }}>⚙️ 셀 관리</span>
              <div style={{ flex: 1, height: 1, background: T.divider }} />
            </div>

            {/* 셀 이름 수정 */}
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
                  disabled={cellSaving || !cellName.trim() || cellName === cell.name}
                  style={{
                    padding: '12px 18px',
                    background: cellName.trim() && cellName !== cell.name ? T.blue : T.tertiary,
                    color: T.white, borderRadius: T.r.btn,
                    fontSize: 14, fontWeight: 700, flexShrink: 0,
                  }}
                >
                  {cellSaving ? '…' : cellSaved ? '✓' : '저장'}
                </button>
              </div>
              {cellSaved && <p style={{ fontSize: 12, color: T.green, marginTop: 6 }}>✓ 저장되었습니다</p>}
            </Section>

            {/* 초대 코드 */}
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
          </>
        )}

        {error && <p style={{ fontSize: 13, color: T.red, marginBottom: 16 }}>{error}</p>}

        {/* 로그아웃 */}
        <button
          onClick={handleSignOut}
          style={{
            width: '100%', padding: '14px',
            background: T.white, color: T.red,
            borderRadius: T.r.btn, fontSize: 15, fontWeight: 600,
            border: `1.5px solid ${T.red}`,
          }}
        >
          로그아웃
        </button>
      </div>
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

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
      <span style={{ fontSize: 13, color: T.secondary }}>{label}</span>
      <span style={{ fontSize: 14, color: T.primary, fontWeight: 500 }}>{value}</span>
    </div>
  )
}
