import type { ReactNode } from 'react'
import type { Errors, Json } from '../../lib/edit'

/** What every section gets: the draft listing, a way to change it, and the errors to show. */
export interface SectionProps {
  L: Json
  lite: boolean
  /** Change the draft: gets a copy to edit in place. */
  edit: (fn: (l: Json) => void) => void
  err: (key: string) => string | undefined
  slug: string
}
export type { Errors }

export const input = 'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink disabled:bg-[#F3F5F8] disabled:text-muted'
export const area = 'w-full resize-y rounded-xl border border-line bg-white p-3 text-sm font-medium text-ink'

export function Panel({ title, sub, right, children }: { title: string; sub?: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF1F5] px-6 pt-5 pb-4">
        <div>
          <h2 className="m-0 text-[22px] font-extrabold tracking-tight">{title}</h2>
          {sub && <p className="mt-1 mb-0 text-[13.5px] font-medium text-muted">{sub}</p>}
        </div>
        {right}
      </div>
      <div className="grid gap-6 px-6 py-6">{children}</div>
    </section>
  )
}

export function Group({ title, sub, children }: { title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="m-0 grid min-w-0 gap-4 border-0 p-0">
      <legend className="mb-1 p-0">
        <span className="block text-[15px] font-extrabold text-ink">{title}</span>
        {sub && <span className="mt-0.5 block text-[13px] font-medium text-muted">{sub}</span>}
      </legend>
      {children}
    </fieldset>
  )
}

export function Field({ label, hint, error, children, className = '' }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold text-muted ${className}`}>
      {label}
      {children}
      {hint && !error && <span className="text-xs font-medium">{hint}</span>}
      {error && <span className="text-xs font-semibold text-bad">{error}</span>}
    </label>
  )
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3 text-sm font-semibold">
      <span>
        {label}
        {hint && <span className="block text-xs font-medium text-muted">{hint}</span>}
      </span>
      <input type="checkbox" className="h-5 w-5 shrink-0 accent-[#E4572E]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

/** A row of choices where one is picked (Yes / No, radio-style buttons). */
export function Choice({ label, value, options, onChange, error }: { label?: ReactNode; value: string | undefined; options: [string, string][]; onChange: (v: string) => void; error?: string }) {
  return (
    <div role="radiogroup" aria-label={typeof label === 'string' ? label : undefined} className="grid gap-2">
      {label && <span className="text-sm font-semibold text-ink">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map(([v, t]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
            className={`h-10 rounded-full border px-4 text-[13px] font-bold transition ${value === v ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy'}`}>
            {t}
          </button>
        ))}
      </div>
      {error && <span className="text-xs font-semibold text-bad">{error}</span>}
    </div>
  )
}
export const YES_NO: [string, string][] = [['yes', 'Yes'], ['no', 'No']]

/** Pick several (tick chips). */
export function Chips({ label, value, options, onChange }: { label?: ReactNode; value: string[] | undefined; options: string[]; onChange: (v: string[]) => void }) {
  const v = value ?? []
  return (
    <div className="grid gap-2">
      {label && <span className="text-sm font-semibold text-ink">{label}</span>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = v.includes(o)
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? v.filter((x) => x !== o) : [...v, o])}
              className={`min-h-9 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition ${on ? 'border-ember bg-[#FFF1EC] text-[#B93A14]' : 'border-line bg-white text-ink hover:border-navy'}`}>
              {on ? '✓ ' : ''}{o}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Select({ value, options, onChange, empty, label }: { value: string | number | undefined; options: (string | [string, string])[]; onChange: (v: string) => void; empty?: string; label?: string }) {
  const list = options.map((o) => (Array.isArray(o) ? o : [o, o]))
  const v = value == null ? '' : String(value)
  if (v && !list.some(([k]) => k === v)) list.unshift([v, v])
  return (
    <select aria-label={label} className={input} value={v} onChange={(e) => onChange(e.target.value)}>
      {empty != null && <option value="">{empty}</option>}
      {list.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
    </select>
  )
}

/** Number box that stores a number (or undefined when empty). */
export function NumberBox({ value, onChange, label, placeholder, min = 0 }: { value: number | string | undefined | null; onChange: (v: number | undefined) => void; label?: string; placeholder?: string; min?: number }) {
  return (
    <input aria-label={label} inputMode="numeric" className={input} placeholder={placeholder} value={value ?? ''}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.]/g, '')
        onChange(t === '' ? undefined : Math.max(min, Number(t)))
      }} />
  )
}

export function Note({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'warn' }) {
  return <p className={`m-0 rounded-xl px-4 py-3 text-[13px] font-medium ${tone === 'warn' ? 'bg-[#FFF6E6] text-[#7A4300]' : 'bg-[#F3F6FA] text-muted'}`}>{children}</p>
}
