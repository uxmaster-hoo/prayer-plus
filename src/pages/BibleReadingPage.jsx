import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'

const DAY_KO = ['일', '월', '화', '수', '목', '금', '토']
const PURPLE = '#8B5CF6'
const PURPLE_LIGHT = '#EDE9FE'

function getLastWeekRange() {
  const now = new Date()
  const thisWeekSun = new Date(now)
  thisWeekSun.setDate(now.getDate() - now.getDay())
  thisWeekSun.setHours(0, 0, 0, 0)
  const lastSat = new Date(thisWeekSun)
  lastSat.setDate(thisWeekSun.getDate() - 1)
  lastSat.setHours(23, 59, 59, 999)
  const lastSun = new Date(lastSat)
  lastSun.setDate(lastSat.getDate() - 6)
  lastSun.setHours(0, 0, 0, 0)
  return { start: lastSun.toISOString(), end: lastSat.toISOString(), sun: lastSun, sat: lastSat }
}

function getStartOf(unit) {
  const now = new Date()
  if (unit === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  return new Date(now.getFullYear(), 0, 1).toISOString()
}

function buildLabels() {
  const now = new Date()
  const { sun, sat } = getLastWeekRange()
  const fmt = (d) => `${d.getMonth() + 1}/${d.getDate()}(${DAY_KO[d.getDay()]})`
  return {
    week:  { main: '지난 주',        sub: `${fmt(sun)} ~ ${fmt(sat)}` },
    month: { main: '이번 달',        sub: `${now.getMonth() + 1}월` },
    year:  { main: `${now.getFullYear()}년`, sub: `1월 ~ ${now.getMonth() + 1}월` },
  }
}

export default function BibleReadingPage() {
  const { cell, user } = useAuth()
  const [stats, setStats]     = useState({ week: 0, month: 0, year: 0 })
  const [myStats, setMyStats] = useState({ week: 0, month: 0, year: 0 })
  const [loading, setLoading] = useState(true)

  const labels = buildLabels()

  useEffect(() => {
    if (!cell) return
    fetchStats()
  }, [cell])

  const fetchStats = async () => {
    setLoading(true)
    const lastWeek  = getLastWeekRange()
    const monthStart = getStartOf('month')
    const yearStart  = getStartOf('year')

    const [{ data: cellPosts }, { data: myPosts }] = await Promise.all([
      supabase.from('posts').select('bible_chapters, created_at')
        .eq('cell_id', cell.id).gte('created_at', yearStart).gt('bible_chapters', 0),
      supabase.from('posts').select('bible_chapters, created_at')
        .eq('cell_id', cell.id).eq('user_id', user.id).gte('created_at', yearStart).gt('bible_chapters', 0),
    ])

    const sumRange = (arr, s, e) => (arr ?? [])
      .filter(p => p.created_at >= s && p.created_at <= e)
      .reduce((a, p) => a + (p.bible_chapters ?? 0), 0)
    const sumFrom  = (arr, f) => (arr ?? [])
      .filter(p => p.created_at >= f)
      .reduce((a, p) => a + (p.bible_chapters ?? 0), 0)

    setStats({
      week:  sumRange(cellPosts, lastWeek.start, lastWeek.end),
      month: sumFrom(cellPosts, monthStart),
      year:  sumFrom(cellPosts, yearStart),
    })
    setMyStats({
      week:  sumRange(myPosts, lastWeek.start, lastWeek.end),
      month: sumFrom(myPosts, monthStart),
      year:  sumFrom(myPosts, yearStart),
    })
    setLoading(false)
  }

  if (!cell) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>
        소속된 셀이 없습니다.
      </div>
    )
  }

  return (
    <div style={{ padding: '16px', background: T.bg, minHeight: '100%' }}>
      <h2 style={{ fontSize: 18, fontWeight: 800, color: T.primary, marginBottom: 16 }}>📖 말씀 읽기 현황</h2>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: T.secondary }}>불러오는 중…</div>
      ) : (
        <>
          {/* 셀 전체 */}
          <Section title="셀 전체">
            <StatRow label={labels.week}  value={stats.week}  color={T.blue} />
            <StatRow label={labels.month} value={stats.month} color={T.green} />
            <StatRow label={labels.year}  value={stats.year}  color={PURPLE} last />
            {/* 2025년 하드코딩 참고 기록 */}
            <div style={{
              marginTop: 12, padding: '10px 14px',
              background: T.bg, borderRadius: 10,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ fontSize: 12, color: T.secondary, fontWeight: 500 }}>📅 2025년 기록</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: T.tertiary }}>5,115장</span>
            </div>
          </Section>

          {/* 내 기록 */}
          <Section
            title="내 기록"
            subtitle="나의 기록 현황은 비공개 기록으로 나에게만 보입니다"
          >
            <StatRow label={labels.week}  value={myStats.week}  color={T.blue} />
            <StatRow label={labels.month} value={myStats.month} color={T.green} />
            <StatRow label={labels.year}  value={myStats.year}  color={PURPLE} last />
          </Section>
        </>
      )}
    </div>
  )
}

function Section({ title, subtitle, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ marginBottom: 8 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: T.secondary }}>{title}</p>
        {subtitle && <p style={{ fontSize: 11, color: T.tertiary, marginTop: 2 }}>{subtitle}</p>}
      </div>
      <div style={{ background: T.white, borderRadius: T.r.card, padding: 16, boxShadow: T.shadow.card }}>
        {children}
      </div>
    </div>
  )
}

// label: { main, sub }  |  color: 숫자 포인트 색상
function StatRow({ label, value, color, last }) {
  const hasValue = value > 0
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      paddingTop: 13, paddingBottom: 13,
      borderBottom: last ? 'none' : `1px solid ${T.divider}`,
    }}>
      {/* 레이블 */}
      <div>
        <div style={{ fontSize: 15, fontWeight: 600, color: T.primary }}>{label.main}</div>
        {label.sub && (
          <div style={{ fontSize: 12, color: T.tertiary, marginTop: 1 }}>{label.sub}</div>
        )}
      </div>

      {/* 숫자 */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
        <span style={{ fontSize: 24, fontWeight: 800, color: hasValue ? color : T.tertiary, lineHeight: 1 }}>
          {value}
        </span>
        {hasValue && (
          <span style={{ fontSize: 14, fontWeight: 600, color: T.secondary }}>장</span>
        )}
      </div>
    </div>
  )
}
