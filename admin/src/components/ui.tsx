import type { ComponentType, ReactNode } from 'react'
import type { Access, Approval, CheckState, Owner } from '../lib/data'
import { Thumb } from './Layout'

export function PageHead({ title, sub, right, eyebrow }: { title: string; sub?: ReactNode; right?: ReactNode; eyebrow?: string }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-1 text-[12px] font-bold tracking-[.08em] text-[#D9481F] uppercase">{eyebrow}</div>}
        <h1 className="m-0 text-[30px] leading-tight font-extrabold tracking-[-.02em] text-ink md:text-[34px]">{title}</h1>
        {sub && <p className="mt-1.5 mb-0 text-[15px] font-medium text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  )
}

export function Card({ title, right, children, className = '' }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${title ? '' : 'no-title'} ${className}`}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
          <h2 className="m-0 text-[19px] font-extrabold tracking-[-.01em]">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, note, tone, tip, icon: Icon }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'ember' | 'warn'; tip?: ReactNode; icon?: ComponentType<{ size?: number }> }) {
  const color = tone === 'ember' ? 'text-[#D9481F]' : tone === 'warn' ? 'text-[#B54708]' : 'text-ink'
  const tile = tone === 'ember' ? 'bg-[#FFEDE6] text-[#D9481F]' : tone === 'warn' ? 'bg-[#FFF3DC] text-[#B54708]' : 'bg-[#EAF0F8] text-navy'
  return (
    <div className="card tip flex flex-col p-5" tabIndex={tip ? 0 : undefined}>
      <div className="flex items-center justify-between gap-3">
        <div className="text-[13px] font-semibold text-muted">{label}</div>
        {Icon && <span aria-hidden className={`flex h-9 w-9 items-center justify-center rounded-xl ${tile}`}><Icon size={18} /></span>}
      </div>
      <div className={`mt-3 text-[34px] leading-none font-extrabold tracking-[-.02em] ${color}`}>{value}</div>
      {note && <div className="mt-2.5 text-xs font-semibold text-muted">{note}</div>}
      {tip && <div className="pop" role="tooltip">{tip}</div>}
    </div>
  )
}

const APPROVAL: Record<Approval, [string, string]> = {
  pending: ['Waiting for review', 'bg-[#FFEFD2] text-[#8A4B00]'],
  approved: ['Approved', 'bg-[#DDF5E7] text-[#137A45]'],
  changes: ['Changes asked', 'bg-[#E8EEF8] text-[#0F2A4A]'],
  rejected: ['Rejected', 'bg-[#FDE3E1] text-[#B42318]'],
}

export function ApprovalChip({ a }: { a: Approval }) {
  const [t, c] = APPROVAL[a]
  return <span className={`chip dot ${c}`}>{t}</span>
}

export function Chip({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'plain'; children: ReactNode }) {
  const c = { good: 'bg-[#DDF5E7] text-[#137A45]', warn: 'bg-[#FFEFD2] text-[#8A4B00]', bad: 'bg-[#FDE3E1] text-[#B42318]', plain: 'bg-[#EEF1F6] text-[#334A68]' }[tone]
  return <span className={`chip ${c}`}>{children}</span>
}

const ACCESS: Record<Access, [string, string]> = {
  admin: ['Full access', 'bg-[#E8EEF8] text-[#0F2A4A]'],
  approved: ['Has access', 'bg-[#DDF5E7] text-[#137A45]'],
  waiting: ['Waiting', 'bg-[#FFEFD2] text-[#8A4B00]'],
  blocked: ['Removed', 'bg-[#FDE3E1] text-[#B42318]'],
}

export function AccessChip({ a }: { a: Access }) {
  const [t, c] = ACCESS[a]
  return <span className={`chip dot ${c}`}>{t}</span>
}

/** Name and sign-in email of the person who uses an InnDesk login. */
export function PersonCell({ o, plain }: { o?: Pick<Owner, 'fullName' | 'email' | 'access'>; plain?: boolean }) {
  if (!o) return <span className="text-muted">—</span>
  const name = o.fullName || o.email?.split('@')[0] || 'No name'
  return (
    <span className="flex items-center gap-3">
      {!plain && <Thumb name={name} size={40} />}
      <span className="min-w-0">
        <span className="block font-bold">{name}</span>
        {(o.email || o.access === 'admin') && <span className="block text-xs font-medium break-all text-muted">{o.email ?? 'Admin login'}</span>}
      </span>
    </span>
  )
}

export const stateTone = (s: CheckState) => (s === 'ok' ? 'good' : s === 'check' ? 'warn' : 'bad') as 'good' | 'warn' | 'bad'

/** Progress bar with a glass popup that lists what is missing. */
export function DoneBar({ done, total, missing }: { done: number; total: number; missing: string[] }) {
  const p = Math.round((done / total) * 100)
  const color = p === 100 ? '#18A058' : p >= 70 ? '#F59E0B' : '#E5484D'
  return (
    <div className="tip flex items-center gap-2" tabIndex={0}>
      <div className="h-1.5 flex-1 rounded-full bg-[rgba(15,42,74,.08)]">
        <div className="h-1.5 rounded-full" style={{ width: `${p}%`, background: color }} />
      </div>
      <b className="text-xs">{done}/{total}</b>
      <div className="pop" role="tooltip">
        <b className="mb-1 block text-[13px]">{missing.length ? `${missing.length} item${missing.length > 1 ? 's' : ''} to check` : 'Everything filled'}</b>
        {missing.length ? missing.map((m) => <div key={m}>{m}</div>) : 'Ready to approve.'}
      </div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-5 py-12 text-center text-sm font-medium text-muted">{children}</div>
}

export function TableBox({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto pb-1">{children}</div>
}

/** Hotel name with its cover photo, for table rows. */
export function HotelCell({ name, city, photo }: { name: string; city?: string; photo?: string }) {
  return (
    <span className="flex items-center gap-3">
      <Thumb src={photo} name={name} size={40} />
      <span className="min-w-0">
        <span className="block font-bold">{name}</span>
        {city && <span className="block text-xs font-medium text-muted">{city}</span>}
      </span>
    </span>
  )
}
