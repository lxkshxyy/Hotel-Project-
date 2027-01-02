import { AnimatePresence, motion } from 'framer-motion'
import { Briefcase, Check, ChevronDown, LogOut, Plus, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAccount } from '../context/AccountContext'
import { useAuth } from '../context/AuthContext'

export const initials = (s: string) =>
  s
    .replace(/@.*/, '')
    .split(/[.\s_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || 'U'

export const displayName = (email: string, name?: string) =>
  name ||
  email
    .replace(/@.*/, '')
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0]!.toUpperCase() + p.slice(1))
    .join(' ')

/** Profile button with the Personal / Business switch. */
export default function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { user, signOut } = useAuth()
  const { company, isBusiness, switchTo } = useAccount()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null
  const name = displayName(user.email, user.name)
  const pick = (m: 'personal' | 'business') => {
    setOpen(false)
    switchTo(m)
    navigate(m === 'business' ? '/biz' : '/')
  }

  const row = (on: boolean) =>
    `flex min-h-11 w-full items-center gap-3 rounded-[10px] border p-2.5 text-left ${on ? 'border-[#C9D7F0] bg-[#EEF3FC]' : 'border-transparent bg-white hover:bg-mist'}`

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 items-center gap-2.5 rounded-xl border border-line-strong bg-white py-1.5 pr-3 pl-1.5 text-ink-900"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-100 text-[13px] font-extrabold text-navy-800">{initials(name)}</span>
        {!compact && (
          <span className="flex flex-col items-start leading-tight">
            <strong className="text-sm">{name}</strong>
            <span className="text-xs text-ink-500">{isBusiness && company ? `${company.name} · Business` : 'Personal account'}</span>
          </span>
        )}
        <ChevronDown className="h-4 w-4 text-ink-700" aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-50 mt-2 flex w-[300px] max-w-[calc(100vw-32px)] flex-col gap-1 rounded-2xl border border-line-strong bg-white p-2 shadow-float"
          >
            <span className="px-2.5 pt-2 pb-1 text-xs font-bold tracking-[0.06em] text-ink-500">SWITCH ACCOUNT</span>
            <button type="button" role="menuitemradio" aria-checked={!isBusiness} className={row(!isBusiness)} onClick={() => pick('personal')}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-100 text-navy-800">
                <User className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="flex flex-1 flex-col">
                <strong className="text-sm">Personal</strong>
                <span className="text-[12.5px] text-ink-500">Member prices · Club points</span>
              </span>
              {!isBusiness && <Check className="h-[18px] w-[18px] text-leaf-700" strokeWidth={2.5} aria-hidden="true" />}
            </button>
            {company ? (
              <button type="button" role="menuitemradio" aria-checked={isBusiness} className={row(isBusiness)} onClick={() => pick('business')}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-800 text-white">
                  <Briefcase className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="flex flex-1 flex-col">
                  <strong className="text-sm">{company.name}</strong>
                  <span className="text-[12.5px] text-ink-500">Business account</span>
                </span>
                {isBusiness && <Check className="h-[18px] w-[18px] text-leaf-700" strokeWidth={2.5} aria-hidden="true" />}
              </button>
            ) : (
              <Link role="menuitem" to="/login?type=business&next=/biz" className={`${row(false)} text-ink-900 no-underline`} onClick={() => setOpen(false)}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-line-strong text-navy-800">
                  <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span className="flex flex-1 flex-col">
                  <strong className="text-sm">Add a business account</strong>
                  <span className="text-[12.5px] text-ink-500">Sign in with your work email</span>
                </span>
              </Link>
            )}
            <div className="mt-1 flex flex-col border-t border-[#EEF1F6] px-1 pt-1 text-sm">
              <Link role="menuitem" to={isBusiness ? '/biz/company' : '/account'} className="rounded-lg px-2 py-2.5 text-ink-700 no-underline hover:bg-mist" onClick={() => setOpen(false)}>
                {isBusiness ? 'Company profile' : 'My profile'}
              </Link>
              <Link role="menuitem" to={isBusiness ? '/biz/trips' : '/bookings'} className="rounded-lg px-2 py-2.5 text-ink-700 no-underline hover:bg-mist" onClick={() => setOpen(false)}>
                {isBusiness ? 'Company trips' : 'My bookings'}
              </Link>
              <button
                type="button"
                role="menuitem"
                className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-left text-ink-700 hover:bg-mist"
                onClick={async () => {
                  setOpen(false)
                  await signOut()
                  navigate('/')
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
