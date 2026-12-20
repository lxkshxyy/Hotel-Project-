import type { ReactNode } from 'react'
import type { Approval, CheckState } from '../lib/data'

export function PageHead({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="m-0 text-[32px] font-extrabold tracking-tight text-ink">{title}</h1>
        {sub && <p className="mt-1.5 text-[15px] font-medium text-muted">{sub}</p>}
      </div>
      {right}
    </header>
  )
}

export function Card({ title, right, children, className = '' }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-[18px] pt-5 pb-2.5">
          <h2 className="m-0 text-xl font-extrabold">{title}</h2>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, note, tone, tip }: { label: string; value: ReactNode; note?: ReactNode; tone?: 'ember' | 'warn'; tip?: ReactNode }) {
  const color = tone === 'ember' ? 'text-[#D9481F]' : tone === 'warn' ? 'text-[#B54708]' : 'text-ink'
  return (
    <div className="card tip p-5" tabIndex={tip ? 0 : undefined}>
      <div className="text-[13px] font-semibold text-muted">{label}</div>
      <div className={`mt-2 text-[34px] font-extrabold tracking-tight ${color}`}>{value}</div>
      {note && <div className="text-xs font-semibold text-muted">{note}</div>}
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
  return <span className={`chip ${c}`}>{t}</span>
}

export function Chip({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'plain'; children: ReactNode }) {
  const c = { good: 'bg-[#DDF5E7] text-[#137A45]', warn: 'bg-[#FFEFD2] text-[#8A4B00]', bad: 'bg-[#FDE3E1] text-[#B42318]', plain: 'bg-[#EEF1F6] text-[#334A68]' }[tone]
  return <span className={`chip ${c}`}>{children}</span>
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
  return <div className="px-[18px] py-10 text-center text-sm font-medium text-muted">{children}</div>
}

export function TableBox({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto pb-1">{children}</div>
}
