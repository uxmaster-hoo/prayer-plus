import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'

const DAY_KO = ['일', '월', '화', '수', '목', '금', '토']
const WEEK_START = new Date(2025, 11, 28) // 2025-12-28 (일)
const YEAR_2026_START = new Date(2026, 0, 1)  // 2026-01-01

function fmtDate(d) {
  return `${d.getMonth() + 1}/${d.getDate()}(${DAY_KO[d.getDay()]})`
}
function formatWeekRange(sun) {
  const sat = new Date(sun); sat.setDate(sun.getDate() + 6)
  return `${fmtDate(sun)} ~ ${fmtDate(sat)}`
}
function generateAllWeeks() {
  const now = new Date()
  const thisWeekSun = new Date(now)
  thisWeekSun.setDate(now.getDate() - now.getDay())
  thisWeekSun.setHours(0, 0, 0, 0)
  const weeks = []
  const cur = new Date(WEEK_START); cur.setHours(0, 0, 0, 0)
  while (cur <= thisWeekSun) {
    const sun = new Date(cur)
    const sat = new Date(cur); sat.setDate(cur.getDate() + 6); sat.setHours(23, 59, 59, 999)
    weeks.push({ key: sun.toISOString(), sun: new Date(sun), sat: new Date(sat), label: formatWeekRange(sun), total: 0, posts: [] })
    cur.setDate(cur.getDate() + 7)
  }
  return weeks.reverse()
}
function mapPostsToWeeks(weeks, posts) {
  return weeks.map(week => {
    const weekPosts = (posts ?? []).filter(p => { const d = new Date(p.created_at); return d >= week.sun && d <= week.sat })
    return { ...week, total: weekPosts.reduce((a, p) => a + (p.bible_chapters ?? 0), 0), posts: weekPosts }
  })
}

export default function BibleManageMemberPage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const { user, cell, profile } = useAuth()

  const [memberName, setMemberName] = useState(state?.name ?? '')
  const [weeks, setWeeks] = useState([])
  const [pending, setPending] = useState({})   // { weekKey: number } — 미저장 변경값
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showWarning, setShowWarning] = useState(false)

  const canManage = profile?.role === 'celleader' || profile?.role === 'superadmin'
  const isSelf = userId === user?.id
  const canAccess = canManage || isSelf
  const hasChanges = Object.keys(pending).length > 0

  // 2026년 전체 합계 — 저장된 값 + 미저장 변경값 반영
  const yearTotal = weeks
    .filter(w => w.sun >= YEAR_2026_START)
    .reduce((sum, w) => sum + (pending[w.key] ?? w.total), 0)

  const pageTitle = isSelf && !canManage ? '나의 말씀 기록'
    : memberName ? `${memberName} · 말씀 기록` : '말씀 기록'

  useEffect(() => {
    if (!cell || !canAccess) { setLoading(false); return }
    fetchData()
  }, [cell, userId])

  const fetchData = async () => {
    setLoading(true)
    if (!memberName) {
      const { data: prof } = await supabase.from('profiles').select('name').eq('id', userId).single()
      if (prof) setMemberName(prof.name)
    }
    const { data: posts } = await supabase
      .from('posts').select('id, bible_chapters, created_at')
      .eq('cell_id', cell.id).eq('user_id', userId)
      .gte('created_at', WEEK_START.toISOString())
      .order('created_at', { ascending: false })
    setWeeks(mapPostsToWeeks(generateAllWeeks(), posts ?? []))
    setLoading(false)
  }

  const handleChange = (weekKey, value) => {
    const week = weeks.find(w => w.key === weekKey)
    if (!week) return
    if (value === week.total) {
      setPending(prev => { const n = { ...prev }; delete n[weekKey]; return n })
    } else {
      setPending(prev => ({ ...prev, [weekKey]: value }))
    }
  }

  const saveAll = async () => {
    setSaving(true)

    // ── 추적 로그 ──────────────────────────────────────────
    console.log('━━ saveAll 시작 ━━')
    console.log('로그인 계정(admin) user.id :', user?.id)
    console.log('수정 대상 멤버    userId   :', userId)
    console.log('대상 셀          cell.id  :', cell?.id)
    console.log('pending 변경 건수:', Object.keys(pending).length)
    // ────────────────────────────────────────────────────────

    for (const [weekKey, newValue] of Object.entries(pending)) {
      const week = weeks.find(w => w.key === weekKey)
      if (!week) continue

      console.log(`\n[주차] ${week.label} → ${newValue}장 | 기존 posts ${week.posts.length}개`)

      if (week.posts.length > 0) {
        const postId = week.posts[0].id

        // ── 저장 시도 로그 ─────────────────────────────────
        console.log('저장 시도:', postId, newValue)
        // ────────────────────────────────────────────────────

        const { data, error: e1 } = await supabase
          .from('posts')
          .update({ bible_chapters: newValue })
          .eq('id', postId)
          .select('id, bible_chapters, user_id')

        // ── 저장 결과 로그 ─────────────────────────────────
        console.log('저장 결과:', data, e1)
        // ────────────────────────────────────────────────────

        if (e1) {
          console.error('[저장 실패]', e1.code, e1.message, e1.details)
        }

        // 같은 주차 나머지 게시물 0으로 초기화
        if (week.posts.length > 1) {
          const restIds = week.posts.slice(1).map(p => p.id)
          const { error: e2 } = await supabase
            .from('posts')
            .update({ bible_chapters: 0 })
            .in('id', restIds)
          if (e2) console.error('[제로화 실패]', e2.code, e2.message)
        }

      } else if (newValue > 0) {
        // 해당 주차에 게시물 없으면 신규 생성
        // user_id는 반드시 멤버 ID (userId) — 관리자 ID(user.id)가 아님
        const createdAt = new Date(week.sun)
        createdAt.setHours(12, 0, 0, 0)

        const insertPayload = {
          cell_id:         cell.id,
          user_id:         userId,          // ← 멤버 ID (URL 파라미터)
          content:         '말씀 읽기 기록',
          bible_chapters:  newValue,
          is_bible_record: true,            // 중보기도 피드에 노출 안 됨
          created_at:      createdAt.toISOString(),
        }

        console.log('신규 생성 payload:', insertPayload)

        const { data, error: e3 } = await supabase
          .from('posts')
          .insert(insertPayload)
          .select('id, user_id, bible_chapters')

        console.log('생성 결과:', data, e3)

        if (e3) {
          console.error('[생성 실패]', e3.code, e3.message, e3.details)
        }
      }
    }

    console.log('━━ saveAll 완료, navigate(-1) ━━')
    setSaving(false)
    navigate(-1)
  }

  const handleBack = () => {
    if (hasChanges) setShowWarning(true)
    else navigate(-1)
  }

  // 경고 모달 "저장하고 나가기" — saveAll이 navigate 포함
  const handleSaveAndLeave = () => saveAll()

  if (!canAccess) {
    return (
      <div style={{ background: T.bg, minHeight: '100vh' }}>
        <PageHeader title="말씀 기록" onBack={() => navigate(-1)} />
        <div style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
          <p style={{ color: T.secondary, fontSize: 14 }}>접근 권한이 없습니다.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: T.bg, minHeight: '100vh', paddingBottom: 100 }}>
      <PageHeader title={pageTitle} onBack={handleBack} hasChanges={hasChanges} />

      <div style={{ padding: 16 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>불러오는 중…</div>
        ) : (
          <>
            {/* 올해 합계 카드 */}
            <YearSummaryCard total={yearTotal} />

            {hasChanges && (
              <div style={{
                marginBottom: 12, padding: '8px 14px',
                background: T.blueLight, borderRadius: 8,
                fontSize: 12, color: T.blue, fontWeight: 600,
              }}>
                ✏️ {Object.keys(pending).length}개 주차 변경됨 — 저장하기 버튼을 눌러 저장하세요
              </div>
            )}
            <div style={{ background: T.white, borderRadius: T.r.card, boxShadow: T.shadow.card, overflow: 'hidden' }}>
              {weeks.map((week, i) => (
                <WeekRow
                  key={week.key}
                  week={week}
                  pendingValue={pending[week.key]}
                  onChange={handleChange}
                  isLast={i === weeks.length - 1}
                />
              ))}
            </div>
            <p style={{ fontSize: 11, color: T.tertiary, textAlign: 'center', marginTop: 12 }}>
              수정 후 하단 [저장하기] 버튼을 눌러야 저장됩니다.
            </p>
          </>
        )}
      </div>

      {/* 하단 고정 저장 버튼 */}
      <div style={{
        position: 'fixed', bottom: 0, left: '50%',
        transform: 'translateX(-50%)',
        width: '100%', maxWidth: 480,
        padding: '12px 16px 24px',
        background: T.white, borderTop: `1px solid ${T.divider}`,
        zIndex: 30,
      }}>
        <button
          onClick={saveAll}
          disabled={!hasChanges || saving}
          style={{
            width: '100%', padding: '15px',
            background: hasChanges ? T.blue : T.tertiary,
            color: T.white, borderRadius: T.r.btn,
            fontSize: 16, fontWeight: 700,
            transition: 'background 0.15s',
          }}
        >
          {saving ? '저장 중…' : hasChanges ? `저장하기 (${Object.keys(pending).length}건)` : '변경사항 없음'}
        </button>
      </div>

      {/* 미저장 경고 모달 */}
      {showWarning && (
        <WarningModal
          onSave={handleSaveAndLeave}
          onDiscard={() => navigate(-1)}
          onCancel={() => setShowWarning(false)}
          saving={saving}
        />
      )}
    </div>
  )
}

// ─── WeekRow ──────────────────────────────────────────────────────
function WeekRow({ week, pendingValue, onChange, isLast }) {
  const savedTotal = week.total
  const isDirty = pendingValue !== undefined
  const displayNum = isDirty ? pendingValue : savedTotal
  const [inputVal, setInputVal] = useState(displayNum === 0 ? '' : String(displayNum))

  useEffect(() => {
    const num = isDirty ? pendingValue : savedTotal
    setInputVal(num === 0 ? '' : String(num))
  }, [pendingValue, savedTotal])

  const handleChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '')
    setInputVal(raw)
    const num = raw === '' ? 0 : Math.min(parseInt(raw, 10) || 0, 200)
    onChange(week.key, num)
  }

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '12px 16px',
      background: isDirty ? '#F0F7FF' : T.white,
      borderBottom: isLast ? 'none' : `1px solid ${T.divider}`,
      transition: 'background 0.15s',
    }}>
      <div style={{ flex: 1 }}>
        <span style={{ fontSize: 13, color: T.primary }}>{week.label}</span>
        {isDirty && (
          <span style={{ fontSize: 11, color: T.blue, marginLeft: 6, fontWeight: 600 }}>수정됨</span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
        <input
          type="text"
          inputMode="numeric"
          value={inputVal}
          placeholder="0"
          onChange={handleChange}
          onFocus={e => e.target.select()}
          style={{
            width: 52, padding: '4px 6px',
            border: `1.5px solid ${isDirty ? T.blue : 'transparent'}`,
            outline: 'none', background: T.inputBg, borderRadius: 8,
            fontSize: 15, fontWeight: 700,
            color: displayNum > 0 ? T.blue : T.tertiary,
            textAlign: 'right',
          }}
        />
        <span style={{ fontSize: 12, fontWeight: 600, color: T.secondary }}>장</span>
      </div>
    </div>
  )
}

// ─── 미저장 경고 모달 ──────────────────────────────────────────────
function WarningModal({ onSave, onDiscard, onCancel, saving }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div onClick={onCancel} style={{ position: 'absolute', inset: 0, background: 'rgba(25,31,40,0.45)' }} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: 480,
        background: T.white, borderRadius: '20px 20px 0 0',
        padding: '28px 20px 36px',
      }}>
        <p style={{ fontSize: 17, fontWeight: 800, color: T.primary, marginBottom: 8 }}>
          저장하지 않은 변경사항이 있어요.
        </p>
        <p style={{ fontSize: 14, color: T.secondary, marginBottom: 24 }}>저장할까요?</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            onClick={onSave}
            disabled={saving}
            style={{
              padding: '15px', background: T.blue, color: T.white,
              borderRadius: T.r.btn, fontSize: 15, fontWeight: 700,
            }}
          >
            {saving ? '저장 중…' : '저장하고 나가기'}
          </button>
          <button
            onClick={onDiscard}
            style={{
              padding: '15px', background: T.bg, color: T.red,
              borderRadius: T.r.btn, fontSize: 15, fontWeight: 600,
            }}
          >
            그냥 나가기
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── 올해 합계 카드 ───────────────────────────────────────────────
function YearSummaryCard({ total }) {
  return (
    <div style={{
      background: T.white, borderRadius: T.r.card,
      boxShadow: T.shadow.card,
      padding: '18px 20px', marginBottom: 12,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <span style={{ fontSize: 15, fontWeight: 600, color: T.primary }}>올해 읽은 말씀</span>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ fontSize: 32, fontWeight: 800, color: T.blue, lineHeight: 1 }}>
          {total.toLocaleString()}
        </span>
        <span style={{ fontSize: 15, fontWeight: 600, color: T.secondary }}>장</span>
      </div>
    </div>
  )
}

// ─── 페이지 헤더 ──────────────────────────────────────────────────
function PageHeader({ title, onBack, hasChanges }) {
  return (
    <div style={{
      background: T.white, borderBottom: `1px solid ${T.divider}`,
      padding: '0 20px', height: 56,
      display: 'flex', alignItems: 'center', gap: 12,
      position: 'sticky', top: 0, zIndex: 10,
    }}>
      <button onClick={onBack} style={{ fontSize: 22, color: T.primary }}>←</button>
      <span style={{ flex: 1, fontSize: 17, fontWeight: 700, color: T.primary }}>{title}</span>
      {hasChanges && (
        <span style={{ fontSize: 12, color: T.blue, fontWeight: 600 }}>미저장</span>
      )}
    </div>
  )
}
