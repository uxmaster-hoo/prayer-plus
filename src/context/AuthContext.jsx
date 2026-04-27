import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [cell, setCell] = useState(null)
  const [loading, setLoading] = useState(true)

  // Flag to block onAuthStateChange from fetching stale data during signup flow.
  // signUp() controls the exact moment fetchUserData is called (after inserts).
  const isSigningUp = useRef(false)

  const fetchUserData = async (userId) => {
    const [{ data: prof }, { data: membership }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase
        .from('cell_members')
        .select('cell_id, cells(*)')
        .eq('user_id', userId)
        .maybeSingle(),
    ])
    setProfile(prof ?? null)
    setCell(membership?.cells ?? null)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchUserData(session.user.id).finally(() => setLoading(false))
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user && !isSigningUp.current) {
        fetchUserData(session.user.id)
      } else if (!session?.user) {
        setProfile(null)
        setCell(null)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  // Handles the full signup flow atomically:
  // auth.signUp → profiles insert → cell_members insert → fetchUserData
  // isSigningUp blocks onAuthStateChange from running fetchUserData early.
  const signUp = async ({ email, password, name, cellId }) => {
    isSigningUp.current = true
    setLoading(true)

    try {
      const { data: authData, error: signupErr } = await supabase.auth.signUp({ email, password })
      if (signupErr) throw signupErr

      const userId = authData.user?.id
      if (!userId) throw new Error('계정 생성에 실패했습니다.')

      const { error: profileErr } = await supabase.from('profiles').insert({
        id: userId, name, email, role: 'member',
      })
      if (profileErr) throw profileErr

      const { error: memberErr } = await supabase.from('cell_members').insert({
        cell_id: cellId, user_id: userId,
      })
      if (memberErr) throw memberErr

      // Inserts are done — now safe to fetch
      await fetchUserData(userId)
      setUser(authData.user)

      const { data: cellData } = await supabase.from('cells').select('name').eq('id', cellId).single()
      supabase.functions.invoke('notify-new-member', {
        body: { newMemberName: name, newMemberEmail: email, cellName: cellData?.name ?? '' },
      }).catch(() => {})
    } finally {
      isSigningUp.current = false
      setLoading(false)
    }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const refreshProfile = async () => {
    if (user) await fetchUserData(user.id)
  }

  return (
    <AuthContext.Provider value={{ user, profile, cell, loading, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
