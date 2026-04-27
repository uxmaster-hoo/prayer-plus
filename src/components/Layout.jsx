import Header from './Header'
import TabBar from './TabBar'

export default function Layout({ children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#F2F4F6' }}>
      <Header />
      <main style={{ flex: 1, paddingTop: 56, paddingBottom: 72, background: '#F2F4F6' }}>
        {children}
      </main>
      <TabBar />
    </div>
  )
}
