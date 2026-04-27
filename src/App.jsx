import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/auth/LoginPage'
import SignupPage from './pages/auth/SignupPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import PrayerFeedPage from './pages/PrayerFeedPage'
import BibleReadingPage from './pages/BibleReadingPage'
import CellMembersPage from './pages/CellMembersPage'
import ProfilePage from './pages/ProfilePage'
import BibleManageMembersPage from './pages/BibleManageMembersPage'
import BibleManageMemberPage from './pages/BibleManageMemberPage'
import { T } from './lib/tokens'

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', background: T.white,
      }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🙏</div>
        <div style={{ fontSize: 14, color: T.secondary }}>로딩 중…</div>
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Layout><PrayerFeedPage /></Layout>} />
      <Route path="/bible" element={<Layout><BibleReadingPage /></Layout>} />
      <Route path="/cell" element={<Layout><CellMembersPage /></Layout>} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/bible-manage" element={<BibleManageMembersPage />} />
      <Route path="/bible-manage/:userId" element={<BibleManageMemberPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
