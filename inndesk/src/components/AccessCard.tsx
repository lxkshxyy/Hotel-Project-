import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useSession } from '../context/Session'
import { askAccess, openLink, sendCode } from '../lib/access'
import { CodeBoxes, useCountdown } from './Auth'

type Step = 'opening' | 'ask' | 'link' | 'code' | 'waiting' | 'blocked'
const main = 'btn min-h-12 w-full bg-pine-800 text-base text-white hover:bg-pine-900 disabled:opacity-60'
const quiet = 'self-center text-[14px] font-bold text-white hover:underline'
const wrap = { overflowWrap: 'anywhere' } as const
const text = (x: unknown) => (x instanceof Error ? x.message : 'Something went wrong. Please try again.')

/** The only way into InnDesk: open the link the admin sent, or ask for access. People with access get a code by email. */
export function AccessCard({ token, onSignedIn }: { token?: string; onSignedIn: () => void }) {
  const { user, enter } = useSession()
  const [step, setStep] = useState<Step>(token ? 'opening' : 'ask')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [tries, setTries] = useState(0)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const timer = useCountdown(59)

  const run = useCallback(async (work: () => Promise<void>) => {
    setError('')
    setBusy(true)
    try {
      await work()
    } catch (x) {
      setError(text(x))
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    if (!token) return
    let live = true
    openLink(token)
      .then((who) => {
        if (!live) return
        if (who) {
          setEmail(who.email)
          setName(who.name)
          setStep('link')
        } else {
          setNote('This link no longer works. You can ask for access here.')
          setStep('ask')
        }
      })
      .catch((x) => {
        if (!live) return
        setError(text(x))
        setStep('ask')
      })
    return () => {
      live = false
    }
  }, [token])

  const code6 = async () => {
    await sendCode(email, name)
    setCode('')
    timer.restart()
    setStep('code')
  }
  const ask = async () => {
    setNote('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Enter a valid email address.')
    const status = await askAccess(email, name)
    if (status === 'approved') await code6()
    else setStep(status)
  }
  const submit = (work: () => Promise<void>) => (e: FormEvent) => {
    e.preventDefault()
    void run(work)
  }
  const again = () => {
    setError('')
    setStep('ask')
  }

  const alert = error && (
    <p role="alert" className="text-[13px] leading-snug font-semibold text-[#ffb4ab]">
      {error}
    </p>
  )

  if (step === 'opening') return <Card title="Opening your link" sub="One moment, please." />
  if (step === 'link' && user?.email.toLowerCase() === email)
    return (
      <Card title={`Welcome back${name ? `, ${name.split(' ')[0]}` : ''}`} sub={`You are signed in as ${email}.`}>
        <button type="button" className={`${main} mt-6`} onClick={onSignedIn}>
          Open InnDesk
        </button>
      </Card>
    )
  if (step === 'link')
    return (
      <Card title={`You have access${name ? `, ${name.split(' ')[0]}` : ''}`} sub="We will send a 6-digit code to your email to open InnDesk.">
        <form onSubmit={submit(code6)} className="mt-6 flex flex-col gap-4">
          <p className="rounded-xl bg-white/10 px-4 py-3 text-center text-[15px] font-bold ring-1 ring-white/20" style={wrap}>{email}</p>
          {alert}
          <button type="submit" className={main} disabled={busy}>
            {busy ? 'Sending…' : 'Send my code'}
          </button>
        </form>
      </Card>
    )
  if (step === 'code')
    return (
      <Card title="Enter your code" sub={<>We sent a 6-digit code to <strong className="text-white" style={wrap}>{email.trim()}</strong>. Check spam too.</>}>
        <form
          onSubmit={submit(async () => {
            try {
              await enter(email, code)
            } catch (x) {
              // Empty boxes, with the cursor back in the first one
              setCode('')
              setTries((n) => n + 1)
              throw x
            }
            onSignedIn()
          })}
          className="mt-6 flex flex-col gap-4"
        >
          <div className="flex justify-center text-ink-900" style={{ width: 0, minWidth: '100%' }}>
            <CodeBoxes key={tries} value={code} onChange={setCode} />
          </div>
          {alert}
          <button type="submit" className={main} disabled={busy || !/^\d{6}$/.test(code)}>
            {busy ? 'Checking…' : 'Open InnDesk'}
          </button>
          {timer.left > 0 ? (
            <span className="self-center text-[13px] font-semibold text-white/75">New code in 0:{String(timer.left).padStart(2, '0')}</span>
          ) : (
            <button type="button" className={quiet} disabled={busy} onClick={() => void run(code6)}>
              Send a new code
            </button>
          )}
          {!token && (
            <button type="button" className={quiet} onClick={again}>
              Use another email
            </button>
          )}
        </form>
      </Card>
    )
  if (step === 'waiting' || step === 'blocked')
    return (
      <Card
        title={step === 'waiting' ? 'Request sent' : 'Access removed'}
        sub={
          step === 'waiting' ? (
            <>The TRPOTELS admin will check your request. Once it is approved, they send you a link that opens InnDesk with <strong className="text-white" style={wrap}>{email.trim()}</strong>.</>
          ) : (
            <><strong className="text-white" style={wrap}>{email.trim()}</strong> can no longer open InnDesk. Contact the TRPOTELS admin if you need access again.</>
          )
        }
      >
        <div className="mt-6 flex flex-col gap-4">
          {alert}
          {step === 'waiting' && (
            <button type="button" className={main} disabled={busy} onClick={() => void run(ask)}>
              {busy ? 'Checking…' : 'Check if I have access'}
            </button>
          )}
          <button type="button" className={quiet} onClick={again}>
            Use another email
          </button>
        </div>
      </Card>
    )
  return (
    <Card title="Ask for access" sub={note || 'Only people approved by the TRPOTELS admin can open InnDesk.'}>
      <form onSubmit={submit(ask)} noValidate className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-white/90">
          Email address
          <input className="field text-ink-900" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-bold text-white/90">
          <span>
            Your name <span className="font-normal text-white/75">(only the first time)</span>
          </span>
          <input className="field text-ink-900" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="First and last name" />
        </label>
        {alert}
        <button type="submit" className={main} disabled={busy}>
          {busy ? 'Please wait…' : 'Ask for access'}
        </button>
        <p className="text-center text-[14px] text-white/85">Already have access? Enter your email and we send you a code.</p>
      </form>
    </Card>
  )
}

function Card({ title, sub, children }: { title: string; sub: ReactNode; children?: ReactNode }) {
  return (
    <section id="access" aria-label="Access to InnDesk" className="w-full max-w-[440px] scroll-mt-6 rounded-2xl bg-pine-950/45 p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.35)] ring-1 ring-white/20 backdrop-blur-xl sm:p-8">
      <h2 className="text-center text-[22px] font-black sm:text-[24px]">{title}</h2>
      <p role="status" className="mt-1 text-center text-[15px] text-white/80">
        {sub}
      </p>
      {children}
    </section>
  )
}
