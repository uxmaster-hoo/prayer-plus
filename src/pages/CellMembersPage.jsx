import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'
import Avatar from '../components/Avatar'

export default function CellMembersPage() {
  const { cell } = useAuth()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!cell) return
    fetchMembers()
  }, [cell])

  const fetchMembers = async () => {
    const { data } = await supabase
      .from('cell_members')
      .select('user_id, joined_at, profiles:user_id(id, name, email, photo_url, role)')
      .eq('cell_id', cell.id)
      .order('joined_at')
    setMembers(data ?? [])
    setLoading(false)
  }

  const isLeader = (member) =>
    member.profiles?.id === cell?.leader_id ||
    member.profiles?.role === 'celleader' ||
    member.profiles?.role === 'superadmin'

  if (!cell) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>
        소속된 셀이 없습니다.
      </div>
    )
  }

  return (
    <div style={{ padding: '16px', background: T.bg, minHeight: '100%' }}>
      <h2 style={{ fontSize: 18, fontWeight: 800, color: T.primary, marginBottom: 4 }}>👥 셀 가족</h2>
      <p style={{ fontSize: 13, color: T.secondary, marginBottom: 16 }}>
        {cell.name} · {members.length}명
      </p>

      <div style={{
        background: T.white, borderRadius: T.r.card,
        boxShadow: T.shadow.card, overflow: 'hidden',
      }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>불러오는 중…</div>
        ) : members.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>멤버가 없습니다.</div>
        ) : (
          members.map((m, i) => (
            <div key={m.user_id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '14px 16px',
              borderBottom: i < members.length - 1 ? `1px solid ${T.divider}` : 'none',
            }}>
              <Avatar name={m.profiles?.name} photoUrl={m.profiles?.photo_url} size={40} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 15, fontWeight: 600, color: T.primary }}>
                    {m.profiles?.name ?? '알 수 없음'}
                  </span>
                  {isLeader(m) && (
                    <span style={{
                      fontSize: 10, fontWeight: 700, color: T.blue,
                      background: T.blueLight, padding: '2px 6px', borderRadius: 10,
                    }}>
                      셀장
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: T.tertiary, marginTop: 1 }}>{m.profiles?.email}</div>
              </div>
              <div style={{ fontSize: 11, color: T.tertiary }}>
                {new Date(m.joined_at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })} 합류
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
