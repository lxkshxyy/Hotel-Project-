import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { demoCompany, type Company } from '../data/business'
import { useAuth } from './AuthContext'

/*
 * Personal / Business account switch.
 * A user who signs in with the Business tab is linked to their company account.
 * Until company accounts live in the database, the link is kept in this browser
 * and every business login joins the sample company (Northwind Logistics).
 */

export type AccountMode = 'personal' | 'business'

interface AccountState {
  /** The company the signed-in user belongs to, if any. */
  company: Company | null
  mode: AccountMode
  /** True when signed in, linked to a company and the Business account is switched on. */
  isBusiness: boolean
  switchTo: (mode: AccountMode) => void
  /** Links the signed-in email to a company and switches to Business. */
  linkCompany: (email: string) => void
}

const LINKS = 'stayeasy.business.links'
const MODE = 'stayeasy.account.mode'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage blocked — the switch still works for this visit */
  }
}

const companies: Record<string, Company> = { [demoCompany.id]: demoCompany }

const AccountContext = createContext<AccountState | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [links, setLinks] = useState<Record<string, string>>(() => read(LINKS, {}))
  const [mode, setMode] = useState<AccountMode>(() => read<AccountMode>(MODE, 'personal'))

  const email = user?.email.toLowerCase() ?? ''
  const company = email && links[email] ? (companies[links[email]] ?? null) : null

  // Signing out always drops back to the personal site.
  useEffect(() => {
    if (!user && mode !== 'personal') {
      setMode('personal')
      write(MODE, 'personal')
    }
  }, [user, mode])

  const switchTo = useCallback((m: AccountMode) => {
    setMode(m)
    write(MODE, m)
  }, [])

  const linkCompany = useCallback((addr: string) => {
    const key = addr.trim().toLowerCase()
    setLinks((prev) => {
      const next = { ...prev, [key]: demoCompany.id }
      write(LINKS, next)
      return next
    })
    setMode('business')
    write(MODE, 'business')
  }, [])

  const value = useMemo<AccountState>(
    () => ({ company, mode, isBusiness: !!company && mode === 'business', switchTo, linkCompany }),
    [company, mode, switchTo, linkCompany],
  )

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAccount() {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error('useAccount must be used inside <AccountProvider>')
  return ctx
}
