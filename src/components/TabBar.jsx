import { useNavigate, useLocation } from 'react-router-dom'
import { T } from '../lib/tokens'
import { useAuth } from '../context/AuthContext'

const tabs = [
  { path: '/', label: '중보기도', icon: '🙏' },
  { path: '/bible', label: '말씀읽기', icon: '📖' },
  { path: '/cell', label: '셀가족', icon: '👥' },
]

export default function TabBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { profile } = useAuth()

  const visibleTabs = tabs.filter(tab =>
    !tab.roles || tab.roles.includes(profile?.role)
  )

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: '50%',
      transform: 'translateX(-50%)',
      width: '100%',
      maxWidth: 480,
      background: T.white,
      borderTop: `1px solid ${T.divider}`,
      display: 'flex',
      zIndex: 50,
      paddingBottom: 'env(safe-area-inset-bottom)',
    }}>
      {visibleTabs.map(tab => {
        const active = location.pathname === tab.path
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            style={{
              flex: 1,
              padding: '8px 4px 10px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: 22, lineHeight: 1 }}>{tab.icon}</span>
            <span style={{
              fontSize: 10,
              fontWeight: active ? 700 : 400,
              color: active ? T.blue : T.tertiary,
              letterSpacing: '-0.3px',
            }}>
              {tab.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
