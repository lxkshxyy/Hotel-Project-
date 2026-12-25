import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useSession } from '../context/Session'
import { supabase } from '../lib/supabase'
import { Mark, Spinner } from './ui'

type Access = 'approved' | 'waiting' | 'blocked'

/**
 * A login can list and update hotels only after the TRPOTELS admin approves it (admin panel → Team access).
 * The database enforces this (admin/supabase/invite-access.sql); this screen only explains it. If the check can't
 * be made, the panel opens and the database still refuses changes from a login without access.
 */
export function AccessGate({ children }: { children: ReactNode }) {
  const { user, owner, signOut } = useSession()
  const [access, setAccess] = useState<Access | null>(null)
  const [busy, setBusy] = useState(false)
  const check = useCallback(async () => {
    if (!supabase) return setAccess('approved')
    setBusy(true)
    const { data, error } = await supabase.rpc('my_listing_access')
    setAccess(!error && (data === 'waiting' || data === 'blocked') ? data : 'approved')
    setBusy(false)
  }, [])
  useEffect(() => void check(), [check, user?.id])
  useEffect(() => {
    if (!access || access === 'approved') return
    const again = () => void check()
    window.addEventListener('focus', again)
    return () => window.removeEventListener('focus', again)
  }, [access, check])

  if (!access) return <Spinner label="Checking your access" />
  if (access === 'approved') return <>{children}</>
  return (
    <main style={{ minHeight: '100dvh' }} className="flex items-center justify-center bg-paper px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-lift ring-1 ring-line sm:p-8">
        <div className="flex justify-center"><Mark size={48} /></div>
        <h1 className="mt-4 text-2xl font-bold text-pine-950">{access === 'waiting' ? 'Waiting for access' : 'Access removed'}</h1>
        <p className="mt-2 text-ink-700">
          {access === 'waiting' ? 'The TRPOTELS admin has to approve your login before you can list or update hotels.' : 'This login can no longer list or update hotels. Contact the TRPOTELS admin if you need access again.'}
        </p>
        <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-[14px] text-ink-700">
          <strong className="block text-ink-900">{owner?.fullName}</strong>
          {user?.email}
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button type="button" className="btn-primary w-full" disabled={busy} onClick={() => void check()}>{busy ? 'Checking…' : 'Check again'}</button>
          <button type="button" className="btn-ghost w-full" onClick={() => void signOut()}>Sign out</button>
        </div>
      </section>
    </main>
  )
}
