import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { T } from '../lib/tokens'
import Avatar from './Avatar'
import { useAuth } from '../context/AuthContext'

const HEADER_H = 56

export default function Header() {
  const { profile, cell } = useAuth()
  const navigate = useNavigate()
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      if (y <= 0) {
        setHidden(false)
      } else if (y > lastY.current + 4) {
        setHidden(true)
      } else if (y < lastY.current - 4) {
        setHidden(false)
      }
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: '50%',
      width: '100%',
      maxWidth: 480,
      height: HEADER_H,
      zIndex: 50,
      background: T.white,
      borderBottom: `1px solid ${T.divider}`,
      padding: '0 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      transform: `translateX(-50%) translateY(${hidden ? '-100%' : '0'})`,
      transition: 'transform 0.28s cubic-bezier(0.4, 0, 0.2, 1)',
      willChange: 'transform',
    }}>
      {/* 좌측: 로고 */}
      <img src="/logo.png" alt="기도 더하기" style={{ height: 20, objectFit: 'contain' }} />

      {/* 우측: 셀 이름 뱃지 + 프로필 아바타 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {cell && (
          <span style={{
            fontSize: 12, fontWeight: 600,
            color: T.blue, background: T.blueLight,
            padding: '3px 10px', borderRadius: 20,
          }}>
            {cell.name}
          </span>
        )}
        <Avatar
          name={profile?.name}
          photoUrl={profile?.photo_url}
          size={34}
          onClick={() => navigate('/profile')}
        />
      </div>
    </div>
  )
}
