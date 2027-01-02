import { motion } from 'framer-motion'
import { Mail } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { site } from '../config/site'
import { useAuth } from '../context/AuthContext'
import { isDemoMode } from '../lib/supabase'

export default function Login() {
  const [params] = useSearchParams()
  const next = params.get('next') || '/'
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/'
  const navigate = useNavigate()
  const { user, sendCode, verifyCode } = useAuth()

  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const codeRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (user) navigate(safeNext, { replace: true })
  }, [user, navigate, safeNext])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    setBusy(true)
    try {
      await sendCode(email.trim())
      setStep('code')
      setCooldown(45)
      setTimeout(() => codeRef.current?.focus(), 50)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the code.')
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await verifyCode(email.trim(), code.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code didn’t work.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="container-page flex justify-center py-10 sm:py-16">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-md p-6 shadow-card sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-800">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-navy-800">{step === 'email' ? `Sign in to ${site.name}` : 'Check your email'}</h1>
        <p className="mt-1 text-ink-500">
          {step === 'email' ? 'New or returning — we’ll email you a 6-digit code. No password needed.' : `We sent a 6-digit code to ${email}.`}
        </p>

        {step === 'email' ? (
          <form onSubmit={send} className="mt-6 flex flex-col gap-4" noValidate>
            <label className="label">
              Email address
              <input
                className="field"
                type="email"
                autoComplete="email"
                inputMode="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!error}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm font-semibold text-ember-600">
                {error}
              </p>
            )}
            <button type="submit" className="btn-primary min-h-12" disabled={busy}>
              {busy ? 'Sending…' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-6 flex flex-col gap-4">
            <label className="label">
              6-digit code
              <input
                ref={codeRef}
                className="field text-center font-mono text-2xl tracking-[0.5em]"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                aria-invalid={!!error}
              />
            </label>
            {isDemoMode && <p className="rounded-lg bg-navy-50 px-3 py-2 text-[13px] text-navy-800">Demo mode: any 6 digits will work.</p>}
            {error && (
              <p role="alert" className="text-sm font-semibold text-ember-600">
                {error}
              </p>
            )}
            <button type="submit" className="btn-primary min-h-12" disabled={busy || code.length !== 6}>
              {busy ? 'Checking…' : 'Verify & continue'}
            </button>
            <div className="flex justify-between text-sm">
              <button type="button" className="font-bold text-navy-800" onClick={() => setStep('email')}>
                Change email
              </button>
              <button type="button" className="font-bold text-navy-800 disabled:text-ink-400" disabled={cooldown > 0 || busy} onClick={() => send()}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
        <p className="mt-6 text-xs text-ink-500">
          By continuing you agree to our{' '}
          <Link to="/policies" className="font-semibold">
            terms and privacy policy
          </Link>
          .
        </p>
      </motion.div>
    </div>
  )
}
