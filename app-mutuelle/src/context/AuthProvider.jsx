import { useEffect, useState } from 'react'
import { memberDirectory, memberProfile } from '../lib/mockData.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { AuthContext } from './authContext.js'

const adminDemoProfile = {
  ...memberDirectory[1],
  id: 'demo-admin',
  authUserId: 'demo-admin',
  fullName: 'Bamba Traoré',
  role: 'admin',
  userType: 'Administrateur',
  avatarInitials: 'BT',
}

const memberDemoProfile = {
  ...memberProfile,
  authUserId: 'demo-member',
  role: 'member',
  userType: 'Membre',
}

function normalizeRole(role) {
  return role === 'admin' ? 'admin' : 'member'
}

function makeInitials(fullName) {
  return String(fullName || 'Utilisateur')
    .split(' ')
    .map((part) => part.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'MC'
}

function normalizeProfile(row, fallbackEmail = '') {
  if (!row) {
    return null
  }

  const fullName = row.full_name || row.fullName || row.email?.split('@')[0] || 'Utilisateur'
  const initials = row.avatar_initials || makeInitials(fullName)
  const authUserId = row.user_id || row.auth_user_id || row.id

  return {
    id: row.member_number || row.id || authUserId,
    authUserId,
    fullName,
    role: normalizeRole(row.role),
    userType: row.role === 'admin' ? 'Administrateur' : 'Membre',
    email: row.email || fallbackEmail,
    phone: row.phone || '',
    community: row.community || 'Mutuelle Communautaire de Yopougon',
    neighborhood: row.neighborhood || '',
    beneficiaryCount: Number(row.beneficiary_count || 0),
    monthlyContribution: Number(row.monthly_contribution || 5000),
    contributionStatus: row.contribution_status || 'À jour',
    nextDueDate: row.next_due_date || '',
    joinDate: row.join_date || '',
    solidarityLevel: row.solidarity_level || '',
    outstandingBalance: row.outstanding_balance || '0 FCFA',
    avatarInitials: initials,
    memberNumber: row.member_number || `MEM-${String(authUserId || row.id || '').slice(0, 8)}`,
    statut: row.statut || 'actif',
  }
}

function buildDemoSession(role, email) {
  const normalizedRole = normalizeRole(role)
  const profile = normalizedRole === 'admin' ? adminDemoProfile : memberDemoProfile

  return {
    access_token: `demo-${normalizedRole}`,
    user: {
      id: profile.authUserId,
      email,
      user_metadata: {
        full_name: profile.fullName,
        role: normalizedRole,
      },
    },
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadProfileForUser = async (user) => {
    if (!user) {
      setProfile(null)
      return null
    }

    if (!isSupabaseConfigured) {
      const demoProfile = user.user_metadata?.role === 'admin' ? adminDemoProfile : memberDemoProfile
      const nextProfile = {
        ...demoProfile,
        authUserId: user.id,
        email: user.email || demoProfile.email,
        fullName: user.user_metadata?.full_name || demoProfile.fullName,
        role: normalizeRole(user.user_metadata?.role || demoProfile.role),
        userType: normalizeRole(user.user_metadata?.role || demoProfile.role) === 'admin'
          ? 'Administrateur'
          : 'Membre',
      }
      setProfile(nextProfile)
      return nextProfile
    }

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (profileError) {
      throw profileError
    }

    if (data) {
      const normalized = normalizeProfile(data, user.email)
      setProfile(normalized)
      return normalized
    }

    const fallbackProfile = normalizeProfile(
      {
        user_id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
        role: user.user_metadata?.role || 'member',
        phone: user.user_metadata?.phone || '',
        avatar_initials: makeInitials(user.user_metadata?.full_name || user.email),
        member_number: `MEM-${String(user.id).slice(0, 8)}`,
      },
      user.email,
    )

    setProfile(fallbackProfile)
    return fallbackProfile
  }

  useEffect(() => {
    let mounted = true

    const hydrate = async () => {
      if (!isSupabaseConfigured) {
        if (mounted) {
          setIsLoading(false)
        }
        return
      }

      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) {
          throw sessionError
        }

        const currentSession = sessionData.session || null
        if (currentSession?.user && mounted) {
          setSession(currentSession)
          await loadProfileForUser(currentSession.user)
        } else if (mounted) {
          setSession(null)
          setProfile(null)
        }
      } catch (requestError) {
        if (mounted) {
          setError(requestError.message)
          setSession(null)
          setProfile(null)
        }
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    hydrate()

    if (!isSupabaseConfigured) {
      return () => {
        mounted = false
      }
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) {
        return
      }

      try {
        if (nextSession?.user) {
          setSession(nextSession)
          await loadProfileForUser(nextSession.user)
        } else {
          setSession(null)
          setProfile(null)
        }
      } catch (requestError) {
        setError(requestError.message)
        setSession(null)
        setProfile(null)
      } finally {
        setIsLoading(false)
      }
    })

    return () => {
      mounted = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  const signIn = async ({ identifier, password }) => {
    setError('')

    if (!isSupabaseConfigured) {
      const demoRole = String(identifier || '').toLowerCase().includes('admin') ? 'admin' : 'member'
      const demoEmail = String(identifier || '').includes('@')
        ? identifier
        : demoRole === 'admin'
          ? 'admin@demo.local'
          : 'member@demo.local'
      const nextSession = buildDemoSession(demoRole, demoEmail)
      setSession(nextSession)
      setProfile(demoRole === 'admin' ? adminDemoProfile : memberDemoProfile)
      return { data: { session: nextSession }, error: null }
    }

    try {
      const cleanedIdentifier = String(identifier || '').trim()
      const loginEmail = cleanedIdentifier.includes('@')
        ? cleanedIdentifier
        : await (async () => {
            const { data, error: resolveError } = await supabase.rpc('resolve_login_email', {
              identifier: cleanedIdentifier,
            })

            if (resolveError) {
              throw resolveError
            }

            if (!data) {
              throw new Error('Aucun compte trouvé pour cet identifiant.')
            }

            return data
          })()

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      })

      if (signInError) {
        throw signInError
      }

      if (data?.session) {
        setSession(data.session)
      }

      if (data?.user) {
        await loadProfileForUser(data.user)
      }

      return { data, error: null }
    } catch (requestError) {
      setError(requestError.message)
      return { data: null, error: requestError }
    }
  }

  const signUp = async ({ email, password, fullName, phone }) => {
    setError('')

    if (!isSupabaseConfigured) {
      const nextSession = buildDemoSession('member', email)
      setSession(nextSession)
      setProfile({
        ...memberDemoProfile,
        fullName,
        email,
        phone: phone || '',
        role: 'member',
      })
      return { data: { session: nextSession }, error: null }
    }

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone || '',
            role: 'member',
          },
        },
      })

      if (signUpError) {
        throw signUpError
      }

      if (data?.session) {
        setSession(data.session)
      }

      if (data?.user) {
        await loadProfileForUser(data.user)
      }

      return { data, error: null }
    } catch (requestError) {
      setError(requestError.message)
      return { data: null, error: requestError }
    }
  }

  const signInDemo = (role) => {
    const normalizedRole = normalizeRole(role)
    const email = normalizedRole === 'admin' ? 'admin@demo.local' : 'member@demo.local'
    const nextSession = buildDemoSession(normalizedRole, email)
    setSession(nextSession)
    setProfile(normalizedRole === 'admin' ? adminDemoProfile : memberDemoProfile)
    setError('')
  }

  const signOut = async () => {
    setError('')

    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut()
      } catch (requestError) {
        setError(requestError.message)
      }
    }

    setSession(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{
        error,
        isAuthenticated: Boolean(session),
        isLoading,
        profile,
        session,
        signIn,
        signInDemo,
        signOut,
        signUp,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
