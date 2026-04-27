import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { T } from '../../lib/tokens'

const DEMOS = [
  { label: '셀장 계정', email: 'leader@demo.com', password: 'demo1234' },
  { label: '멤버 계정', email: 'member@demo.com', password: 'demo1234' },
]

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || '로그인에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (demo) => {
    setEmail(demo.email)
    setPassword(demo.password)
    setError('')
  }

  return (
    <div style={{ minHeight: '100vh', background: T.white, display: 'flex', flexDirection: 'column' }}>
      {/* Hero */}
      <div style={{
        background: `linear-gradient(135deg, ${T.blue} 0%, #1A6EDB 100%)`,
        padding: '56px 28px 40px',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 52, marginBottom: 12 }}>🙏</div>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: T.white, letterSpacing: '-0.5px' }}>기도 더하기</h1>
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 6 }}>셀 가족과 함께 기도해요</p>
      </div>

      {/* Form */}
      <div style={{ flex: 1, padding: '32px 24px 24px' }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <InputField
            label="이메일"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="이메일 주소"
            autoComplete="email"
          />
          <InputField
            label="비밀번호"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="비밀번호"
            autoComplete="current-password"
          />

          {error && (
            <div style={{ fontSize: 13, color: T.red, padding: '8px 12px', background: '#FFF0F0', borderRadius: 8 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !email || !password}
            style={{
              marginTop: 4, padding: '15px',
              background: email && password ? T.blue : T.tertiary,
              color: T.white, borderRadius: T.r.btn,
              fontSize: 16, fontWeight: 700, transition: 'background 0.15s',
            }}
          >
            {loading ? '로그인 중…' : '로그인'}
          </button>
        </form>

        {/* Links */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          <Link to="/forgot-password" style={{ fontSize: 13, color: T.secondary, textDecoration: 'none' }}>
            비밀번호 찾기
          </Link>
          <Link to="/signup" style={{ fontSize: 13, color: T.blue, fontWeight: 600, textDecoration: 'none' }}>
            회원가입
          </Link>
        </div>

        {/* Demo accounts */}
        <div style={{ marginTop: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ flex: 1, height: 1, background: T.divider }} />
            <span style={{ fontSize: 12, color: T.tertiary }}>데모 계정</span>
            <div style={{ flex: 1, height: 1, background: T.divider }} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {DEMOS.map(d => (
              <button
                key={d.email}
                onClick={() => fillDemo(d)}
                style={{
                  flex: 1, padding: '10px',
                  background: T.blueLight, color: T.blue,
                  borderRadius: T.r.btn, fontSize: 13, fontWeight: 600,
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
          <p style={{ fontSize: 11, color: T.tertiary, textAlign: 'center', marginTop: 8 }}>
            데모 계정은 Supabase에서 직접 생성 후 사용하세요
          </p>
        </div>
      </div>
    </div>
  )
}

function InputField({ label, ...props }) {
  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 600, color: T.secondary, display: 'block', marginBottom: 5 }}>
        {label}
      </label>
      <input
        {...props}
        style={{
          width: '100%', padding: '13px 14px',
          background: T.inputBg, border: 'none', outline: 'none',
          borderRadius: T.r.input, fontSize: 15, color: T.primary,
        }}
      />
    </div>
  )
}
