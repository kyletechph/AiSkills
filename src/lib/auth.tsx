import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DEMO_SESSION_KEY, signIn as apiSignIn, signOut as apiSignOut } from './api'
import { supabase } from './supabase'

type AuthState = {
  /** undefined while the session is being restored */
  email: string | null | undefined
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null | undefined>(() => (supabase ? undefined : sessionStorage.getItem(DEMO_SESSION_KEY)))

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setEmail(session?.user.email ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  const value: AuthState = {
    email,
    signIn: async (e, p) => {
      await apiSignIn(e, p)
      if (!supabase) setEmail(e)
    },
    signOut: async () => {
      await apiSignOut()
      setEmail(null)
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
