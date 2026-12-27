import { useState, type FormEvent } from 'react'
import { supabase, configured } from '../lib/supabase'
import { useAdmin } from '../context/Admin'

export default function Login() {
  const { access, session, signOut } = useAdmin()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  async function send(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } })
    setBusy(false)
    if (error) return setMsg(/not found|signups not allowed/i.test(error.message) ? 'This email has no TRPOTELS account.' : error.message)
    setSent(true)
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setMsg('That code is wrong or has expired. Ask for a new one.')
  }

  const blocked = session && (access === 'not-admin' || access === 'setup-missing')

  return (
    <div className="flex min-h-screen items-center justify-center p-5">
      <div className="card w-full max-w-[420px] p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember text-lg font-extrabold text-white">T</span>
          <div>
            <div className="text-lg font-extrabold tracking-[.06em] text-navy">TRPOTELS</div>
            <div className="text-xs font-semibold text-muted">Admin control centre</div>
          </div>
        </div>

        {!configured && <p className="mb-4 rounded-xl bg-[#FDE3E1] p-3 text-sm font-semibold text-bad">Supabase keys are missing. Copy .env.example to .env and fill it in.</p>}

        {blocked ? (
          <>
            <h1 className="m-0 text-2xl font-extrabold">No admin access</h1>
            <p className="mt-2 text-sm font-medium text-muted">
              {access === 'setup-missing'
                ? 'The admin step has not been added to the database yet (supabase/admin.sql).'
                : `${session.user.email} is signed in, but it is not on the admin list.`}
            </p>
            <button type="button" className="gb mt-5 h-12 w-full text-navy" onClick={() => void signOut()}>Use another email</button>
          </>
        ) : !sent ? (
          <form onSubmit={send}>
            <h1 className="m-0 text-2xl font-extrabold">Sign in</h1>
            <p className="mt-1.5 text-sm font-medium text-muted">We'll email you a 6-digit code.</p>
            <label className="mt-5 block text-sm font-semibold" htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px]" />
            {msg && <p className="mt-3 text-sm font-semibold text-bad" role="alert">{msg}</p>}
            <button type="submit" disabled={busy} className="gp mt-5 h-12 w-full">{busy ? 'Sending…' : 'Send code'}</button>
          </form>
        ) : (
          <form onSubmit={verify}>
            <h1 className="m-0 text-2xl font-extrabold">Enter the code</h1>
            <p className="mt-1.5 text-sm font-medium text-muted">Sent to {email}</p>
            <label className="mt-5 block text-sm font-semibold" htmlFor="code">6-digit code</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-white px-4 text-lg tracking-[.3em]" />
            {msg && <p className="mt-3 text-sm font-semibold text-bad" role="alert">{msg}</p>}
            <button type="submit" disabled={busy} className="gp mt-5 h-12 w-full">{busy ? 'Checking…' : 'Sign in'}</button>
            <button type="button" className="gb mt-2.5 h-11 w-full text-navy" onClick={() => { setSent(false); setCode('') }}>Change email</button>
          </form>
        )}
      </div>
    </div>
  )
}
