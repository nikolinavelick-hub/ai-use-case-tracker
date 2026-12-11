// AuthContext: one place that knows who is logged in.
//
// Any component can call useAuth() to get:
//   user       - the Supabase auth user (or null when logged out)
//   profile    - the user's row from `profiles`: { full_name, role, department_id }
//   isManager  - true when profile.role is 'manager'
//   loading    - true while we are still finding out who is logged in
//   signOut()  - logs the user out
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // `undefined` means "we don't know yet"; `null` means "nobody is logged in".
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // 1. Keep the session up to date.
  // onAuthStateChange fires once right away with the saved session
  // (INITIAL_SESSION), and again on every login, logout and token refresh.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const sessionKnown = session !== undefined
  const userId = session?.user?.id

  // 2. Whenever the logged-in user changes, load their profile row.
  // (Done here and not inside onAuthStateChange, because Supabase advises
  // against calling Supabase from inside that callback.)
  useEffect(() => {
    if (!sessionKnown) return

    if (!userId) {
      setProfile(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)

    supabase
      .from('profiles')
      .select('full_name, role, department_id')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Could not load profile:', error.message)
        setProfile(data ?? null)
        setLoading(false)
      })

    // If the user changes before the answer arrives, ignore the old answer.
    return () => {
      cancelled = true
    }
  }, [sessionKnown, userId])

  async function signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) console.error('Could not sign out:', error.message)
  }

  const value = {
    user: session?.user ?? null,
    profile,
    isManager: profile?.role === 'manager',
    loading,
    signOut,
  }

  // Until we know who is logged in, show only a small loading text.
  // This stops a refresh on a protected page from flashing the login page.
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500">
        Loading...
      </div>
    )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Use this in any component: const { user, profile, isManager } = useAuth()
export function useAuth() {
  return useContext(AuthContext)
}
