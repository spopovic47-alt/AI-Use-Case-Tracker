import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { supabase } from './supabase'

const AuthContext = createContext(null)

function readError(error) {
  if (!error) return ''
  const message = error.message ?? String(error)
  if (/invalid login credentials/i.test(message)) {
    return 'That email and password do not match an account.'
  }
  if (/email not confirmed/i.test(message)) {
    return 'Confirm your email address before logging in.'
  }
  if (/already registered|already been registered/i.test(message)) {
    return 'An account with that email already exists. Try logging in.'
  }
  if (/password should be at least/i.test(message)) {
    return 'Use a password of at least 8 characters.'
  }
  return message
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [error, setError] = useState('')

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return null
    }

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, role, department_id, departments(name)')
      .eq('id', userId)
      .maybeSingle()

    if (profileError) {
      setError(profileError.message)
      return null
    }

    const next = data
      ? {
          id: data.id,
          full_name: data.full_name,
          role: data.role,
          department_id: data.department_id,
          department: data.departments ? data.departments.name : null,
        }
      : null

    setProfile(next)
    return next
  }, [])

  useEffect(() => {
    let alive = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!alive) return
        setSession(data.session ?? null)
        setSessionLoading(false)
      })
      .catch(() => {
        if (alive) setSessionLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!alive) return
        setSession(nextSession ?? null)
      },
    )

    return () => {
      alive = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  // Load the profile whenever the signed-in user changes. Kept out of the
  // auth callback on purpose: Supabase warns about calling into its client from
  // inside onAuthStateChange.
  useEffect(() => {
    let alive = true
    const userId = session?.user?.id

    if (!userId) {
      setProfile(null)
      return () => {
        alive = false
      }
    }

    setProfileLoading(true)
    loadProfile(userId).finally(() => {
      if (alive) setProfileLoading(false)
    })

    return () => {
      alive = false
    }
  }, [session?.user?.id, loadProfile])

  const signIn = useCallback(async (email, password) => {
    setError('')
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (signInError) {
      const message = readError(signInError)
      setError(message)
      return { error: message }
    }
    return { error: null }
  }, [])

  const signUp = useCallback(async ({ email, password, fullName }) => {
    setError('')
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    })

    if (signUpError) {
      const message = readError(signUpError)
      setError(message)
      return { error: message }
    }

    return { error: null, needsConfirmation: !data.session }
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }, [])

  /** Sets the department picked right after sign-up. */
  const setDepartment = useCallback(
    async (departmentId) => {
      if (!session?.user?.id) {
        return { error: 'You need to be logged in.' }
      }
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ department_id: departmentId || null })
        .eq('id', session.user.id)

      if (updateError) {
        const message = readError(updateError)
        setError(message)
        return { error: message }
      }

      await loadProfile(session.user.id)
      return { error: null }
    },
    [session?.user?.id, loadProfile],
  )

  const value = useMemo(() => {
    const user = session?.user ?? null
    return {
      session,
      user,
      profile,
      error,
      setError,
      loading: sessionLoading || profileLoading,
      isManager: profile?.role === 'manager',
      signIn,
      signUp,
      signOut,
      setDepartment,
      refreshProfile: () => loadProfile(session?.user?.id),
    }
  }, [
    session,
    profile,
    error,
    sessionLoading,
    profileLoading,
    signIn,
    signUp,
    signOut,
    setDepartment,
    loadProfile,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return context
}
