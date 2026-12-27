import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { loadAll, type AdminData } from '../lib/data'

type Access = 'checking' | 'signed-out' | 'not-admin' | 'setup-missing' | 'admin'

interface Ctx {
  session: Session | null
  access: Access
  data: AdminData | null
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  signOut: () => Promise<void>
}

const AdminCtx = createContext<Ctx | null>(null)

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [access, setAccess] = useState<Access>('checking')
  const [data, setData] = useState<AdminData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setData(await loadAll())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the data')
    } finally {
      setLoading(false)
    }
  }, [])

  const check = useCallback(async (s: Session | null) => {
    setSession(s)
    if (!s) return setAccess('signed-out')
    const { data: ok, error: err } = await supabase.rpc('is_admin')
    if (err) return setAccess(/could not find|does not exist/i.test(err.message) ? 'setup-missing' : 'not-admin')
    setAccess(ok ? 'admin' : 'not-admin')
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: d }) => check(d.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { void check(s) })
    return () => sub.subscription.unsubscribe()
  }, [check])

  useEffect(() => {
    if (access === 'admin') void reload()
    else setData(null)
  }, [access, reload])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  return <AdminCtx.Provider value={{ session, access, data, loading, error, reload, signOut }}>{children}</AdminCtx.Provider>
}

export function useAdmin() {
  const c = useContext(AdminCtx)
  if (!c) throw new Error('useAdmin outside AdminProvider')
  return c
}
