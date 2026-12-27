import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { friendly } from '../lib/access'
import { getOwner, saveOwner as persistOwner } from '../lib/store'
import { authLinkUsed, isDemoMode, supabase } from '../lib/supabase'
import type { Owner } from '../lib/types'

/*
 * Signing in: a 6-digit code sent to an email the TRPOTELS admin has given access to (lib/access.ts). No passwords.
 * In local demo mode any 6 digits work and the user is kept in this browser.
 *
 * Live mode needs, in Supabase → Authentication, the "Confirm signup" and "Magic link" email templates
 * showing {{ .Token }}.
 */

export interface SessionUser {
  id: string
  email: string
  name: string
}

interface SessionState {
  user: SessionUser | null
  owner: Owner | null
  loading: boolean
  /** Signs in with the code that was emailed. */
  enter: (email: string, code: string) => Promise<void>
  signOut: () => Promise<void>
  saveOwner: (o: Owner) => Promise<void>
}

const Ctx = createContext<SessionState | null>(null)
const DEMO_USER = 'inndesk.demo.user'

const norm = (e: string) => e.trim().toLowerCase()

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [owner, setOwner] = useState<Owner | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemoMode || !supabase) {
      let u: SessionUser | null = null
      try {
        const raw = localStorage.getItem(DEMO_USER)
        if (raw) u = JSON.parse(raw)
      } catch {
        /* ignore */
      }
      if (u) setUser({ ...u, name: u.name ?? '' })
      else setLoading(false)
      return
    }
    const toUser = (u: { id: string; email?: string; user_metadata?: { full_name?: string } } | undefined) => (u ? { id: u.id, email: u.email ?? '', name: u.user_metadata?.full_name ?? '' } : null)
    // Arriving from a reset-password email: start signed out.
    const start = authLinkUsed === 'recovery' ? supabase.auth.signOut({ scope: 'local' }) : Promise.resolve()
    start.then(() => supabase!.auth.getSession()).then(({ data }) => {
      const u = toUser(data.session?.user)
      setUser(u)
      if (!u) setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // A password-reset session must never open the panel; people sign in with a code instead.
      if (event === 'PASSWORD_RECOVERY') {
        void supabase?.auth.signOut()
        setUser(null)
        setLoading(false)
        return
      }
      setUser((cur) => (cur?.id === session?.user?.id ? cur : toUser(session?.user)))
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Load the owner profile; the first sign-in creates it from the name on the access list.
  useEffect(() => {
    if (!user) {
      setOwner(null)
      return
    }
    let live = true
    setLoading(true)
    ;(async () => {
      let o = await getOwner(user.id, user.email)
      if (!o) {
        o = { id: user.id, email: user.email, fullName: user.name || user.email.split('@')[0], phone: '', businessName: '', role: 'Owner', gstin: '', notify: { email: true, sms: false, whatsapp: true } }
        await persistOwner(o)
      }
      return o
    })()
      .then((o) => live && setOwner(o))
      .catch(() => live && setOwner(null))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [user])

  const saveOwner = useCallback(async (o: Owner) => {
    await persistOwner(o)
    setOwner(o)
  }, [])

  const value = useMemo<SessionState>(
    () => ({
      user,
      owner,
      loading,
      saveOwner,
      async enter(email, code) {
        if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code.')
        if (isDemoMode || !supabase) {
          const u = { id: `owner-${norm(email)}`, email: norm(email), name: '' }
          localStorage.setItem(DEMO_USER, JSON.stringify(u))
          setUser(u)
          return
        }
        const { error } = await supabase.auth.verifyOtp({ email: norm(email), token: code, type: 'email' })
        if (error) throw new Error(friendly(error.message))
      },
      async signOut() {
        if (isDemoMode || !supabase) localStorage.removeItem(DEMO_USER)
        else await supabase.auth.signOut()
        setUser(null)
      },
    }),
    [user, owner, loading, saveOwner],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSession must be used inside <SessionProvider>')
  return c
}
