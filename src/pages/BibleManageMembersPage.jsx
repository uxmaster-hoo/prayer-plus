import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'
import Avatar from '../components/Avatar'

export default function BibleManageMembersPage() {
  const navigate = useNavigate()
  const { cell, profile } = useAuth()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  const canManage = profile?.role === 'celleader' || profile?.role === 'superadmin'

  useEffect(() => {
    if (!cell || !canManage) { setLoading(false); return }
    supabase
      .from('cell_members')
      .select('user_id, joined_at, profiles:user_id(id, name, photo_url)')
      .eq('cell_id', cell.id)
      .order('joined_at')
      .then(({ data }) => { setMembers(data ?? []); setLoading(false) })
  }, [cell])

  if (!canManage) {
    return (
      <div style={{ background: T.bg, minHeight: '100vh' }}>
        <PageHeader title="말씀 기록 관리" onBack={() => navigate(-1)} />
        <div style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
          <p style={{ color: T.secondary, fontSize: 14 }}>권한이 없습니다.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: T.bg, minHeight: '100vh' }}>
      <PageHeader title="말씀 기록 관리" onBack={() => navigate(-1)} />
      <div style={{ padding: 16 }}>
        <div style={{ background: T.white, borderRadius: T.r.card, boxShadow: T.shadow.card, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>불러오는 중…</div>
          ) : members.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>멤버가 없습니다.</div>
          ) : (
            members.map((m, i) => (
              <button
                key={m.user_id}
                onClick={() => navigate(`/bible-manage/${m.user_id}`, { state: { name: m.profiles?.name } })}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  width: '100%', padding: '14px 16px', background: 'none',
                  borderBottom: i < members.length - 1 ? `1px solid ${T.divider}` : 'none',
                  textAlign: 'left', cursor: 'pointer',
                }}
              >
                <Avatar name={m.profiles?.name} photoUrl={m.profiles?.photo_url} size={36} />
                <span style={{ flex: 1, fontSize: 15, fontWeight: 600, color: T.primary }}>
                  {m.profiles?.name ?? '알 수 없음'}
                </span>
                <span style={{ fontSize: 20, color: T.tertiary, lineHeight: 1 }}>›</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function PageHeader({ title, onBack }) {
  return (
    <div style={{
      background: '#fff', borderBottom: `1px solid ${T.divider}`,
      padding: '0 20px', height: 56,
      display: 'flex', alignItems: 'center', gap: 12,
      position: 'sticky', top: 0, zIndex: 10,
    }}>
      <button onClick={onBack} style={{ fontSize: 22, color: T.primary }}>←</button>
      <span style={{ fontSize: 17, fontWeight: 700, color: T.primary }}>{title}</span>
    </div>
  )
}
