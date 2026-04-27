import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { T } from '../../lib/tokens'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)
    if (err) { setError(err.message); return }
    setSent(true)
  }

  return (
    <div style={{ minHeight: '100vh', background: T.white }}>
      <div style={{ padding: '16px 20px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => navigate('/login')} style={{ fontSize: 22, color: T.primary }}>←</button>
        <span style={{ fontSize: 17, fontWeight: 700, color: T.primary }}>비밀번호 찾기</span>
      </div>

      <div style={{ padding: '40px 24px' }}>
        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>📧</div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: T.primary, marginBottom: 8 }}>이메일을 확인하세요</h2>
            <p style={{ fontSize: 14, color: T.secondary, lineHeight: 1.6 }}>
              <strong>{email}</strong>으로 비밀번호 재설정 링크를 보냈습니다.
              이메일을 확인해주세요.
            </p>
            <button
              onClick={() => navigate('/login')}
              style={{
                marginTop: 32, width: '100%', padding: '15px',
                background: T.blue, color: T.white,
                borderRadius: T.r.btn, fontSize: 16, fontWeight: 700,
              }}
            >
              로그인으로 돌아가기
            </button>
          </div>
        ) : (
          <>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: T.primary, marginBottom: 6 }}>비밀번호 재설정</h2>
            <p style={{ fontSize: 14, color: T.secondary, marginBottom: 28 }}>
              가입한 이메일 주소를 입력하면 재설정 링크를 보내드립니다.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: T.secondary, display: 'block', marginBottom: 5 }}>
                  이메일
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="이메일 주소"
                  autoComplete="email"
                  style={{
                    width: '100%', padding: '13px 14px',
                    background: T.inputBg, border: 'none', outline: 'none',
                    borderRadius: T.r.input, fontSize: 15, color: T.primary,
                  }}
                />
              </div>

              {error && (
                <p style={{ fontSize: 13, color: T.red }}>{error}</p>
              )}

              <button
                type="submit"
                disabled={loading || !email}
                style={{
                  padding: '15px',
                  background: email ? T.blue : T.tertiary,
                  color: T.white, borderRadius: T.r.btn,
                  fontSize: 16, fontWeight: 700,
                }}
              >
                {loading ? '전송 중…' : '재설정 링크 보내기'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
