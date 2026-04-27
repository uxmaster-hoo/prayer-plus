import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { T } from '../../lib/tokens'

export default function SignupPage() {
  const navigate = useNavigate()
  const { signUp } = useAuth()
  const [step, setStep] = useState(1)
  const [inviteCode, setInviteCode] = useState('')
  const [cell, setCell] = useState(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const verifyCode = async () => {
    if (!inviteCode.trim()) return
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('cells')
      .select('id, name')
      .eq('invite_code', inviteCode.trim().toUpperCase())
      .maybeSingle()
    setLoading(false)
    if (err) { setError(`오류: ${err.message}`); return }
    if (!data) { setError('유효하지 않은 초대 코드입니다.'); return }
    setCell(data)
    setStep(2)
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    if (!name.trim() || !email || !password) return
    if (password.length < 6) { setError('비밀번호는 6자 이상이어야 합니다.'); return }
    setLoading(true)
    setError('')
    try {
      await signUp({ email, password, name: name.trim(), cellId: cell.id })
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message || '가입에 실패했습니다.')
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: T.white }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => step === 1 ? navigate('/login') : setStep(1)} style={{ fontSize: 22, color: T.primary }}>
          ←
        </button>
        <span style={{ fontSize: 17, fontWeight: 700, color: T.primary }}>회원가입</span>
      </div>

      {/* Step indicator */}
      <div style={{ padding: '20px 24px 0', display: 'flex', gap: 6 }}>
        {[1, 2].map(s => (
          <div key={s} style={{
            flex: 1, height: 4, borderRadius: 2,
            background: s <= step ? T.blue : T.divider,
            transition: 'background 0.3s',
          }} />
        ))}
      </div>

      <div style={{ padding: '28px 24px 24px' }}>
        {step === 1 ? (
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: T.primary, marginBottom: 6 }}>초대 코드 입력</h2>
            <p style={{ fontSize: 14, color: T.secondary, marginBottom: 28 }}>셀장에게 받은 초대 코드를 입력하세요</p>

            <label style={{ fontSize: 13, fontWeight: 600, color: T.secondary, display: 'block', marginBottom: 6 }}>
              초대 코드
            </label>
            <input
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && verifyCode()}
              placeholder="예: ABC123"
              maxLength={8}
              style={{
                width: '100%', padding: '13px 14px',
                background: T.inputBg, border: 'none', outline: 'none',
                borderRadius: T.r.input, fontSize: 18, fontWeight: 700,
                color: T.primary, letterSpacing: '4px', textAlign: 'center',
              }}
            />
            {error && <p style={{ fontSize: 13, color: T.red, marginTop: 8 }}>{error}</p>}

            <button
              onClick={verifyCode}
              disabled={loading || !inviteCode.trim()}
              style={{
                marginTop: 20, width: '100%', padding: '15px',
                background: inviteCode.trim() ? T.blue : T.tertiary,
                color: T.white, borderRadius: T.r.btn, fontSize: 16, fontWeight: 700,
              }}
            >
              {loading ? '확인 중…' : '코드 확인'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: T.primary, marginBottom: 4 }}>계정 만들기</h2>
              <p style={{ fontSize: 14, color: T.secondary }}>
                <span style={{ color: T.blue, fontWeight: 600 }}>{cell?.name}</span> 셀에 합류합니다
              </p>
            </div>

            <InputField label="이름" value={name} onChange={e => setName(e.target.value)} placeholder="실명을 입력하세요" />
            <InputField label="이메일" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="이메일 주소" autoComplete="email" />
            <InputField label="비밀번호" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="6자 이상" autoComplete="new-password" />

            {error && (
              <div style={{ fontSize: 13, color: T.red, padding: '8px 12px', background: '#FFF0F0', borderRadius: 8 }}>{error}</div>
            )}

            <button
              type="submit"
              disabled={loading || !name.trim() || !email || !password}
              style={{
                marginTop: 4, padding: '15px',
                background: name && email && password ? T.blue : T.tertiary,
                color: T.white, borderRadius: T.r.btn, fontSize: 16, fontWeight: 700,
              }}
            >
              {loading ? '가입 중…' : '가입 완료'}
            </button>
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: T.secondary }}>
          이미 계정이 있으신가요?{' '}
          <Link to="/login" style={{ color: T.blue, fontWeight: 600, textDecoration: 'none' }}>로그인</Link>
        </p>
      </div>
    </div>
  )
}

function InputField({ label, ...props }) {
  return (
    <div>
      <label style={{ fontSize: 13, fontWeight: 600, color: T.secondary, display: 'block', marginBottom: 5 }}>{label}</label>
      <input {...props} style={{
        width: '100%', padding: '13px 14px',
        background: T.inputBg, border: 'none', outline: 'none',
        borderRadius: T.r.input, fontSize: 15, color: T.primary,
      }} />
    </div>
  )
}
