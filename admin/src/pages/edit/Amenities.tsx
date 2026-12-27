import { useState } from 'react'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { amenityGroups, checkTimes, timeLabel } from '../../inndesk/options'
import { amenityDetails, amenityForms, poolDepths, weekDays, type FormField } from '../../inndesk/amenityDetails'
import type { Json } from '../../lib/edit'
import { Chips, Choice, Field, Group, input, Note, NumberBox, Panel, Select, YES_NO, type SectionProps } from './kit'

const hours = checkTimes.map((t) => [t, timeLabel(t)] as [string, string])
const nice = (l: string) => { const t = l.replace(/^Select ?/, ''); return t ? t[0].toUpperCase() + t.slice(1) : 'Details' }
const label = (id: string) => amenityGroups.flatMap((g) => g.items).find((a) => a.id === id)?.label ?? id

export default function Amenities({ L, lite, edit }: SectionProps) {
  const ticked = L.amenities as string[]
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(amenityGroups[0].group)
  const toggle = (id: string) => edit((l) => {
    if (l.amenities.includes(id)) {
      l.amenities = l.amenities.filter((x: string) => x !== id)
      delete l.amenityDetails[id]
      delete l.amenityEntries[id]
    } else l.amenities.push(id)
  })
  const term = q.trim().toLowerCase()
  const groups = amenityGroups.map((g) => ({ ...g, items: term ? g.items.filter((a) => a.label.toLowerCase().includes(term)) : g.items })).filter((g) => g.items.length)

  return (
    <Panel title={`Amenities · ${ticked.length}`} sub="What the property offers, with the details guests see (parking, pool, Wi-Fi, front desk…).">
      {ticked.length > 0 && (
        <Group title="Ticked now" sub="Tap one to untick it.">
          <div className="flex flex-wrap gap-2">
            {ticked.map((id) => (
              <button key={id} type="button" onClick={() => toggle(id)} className="min-h-9 rounded-full border border-ember bg-[#FFF1EC] px-3.5 py-1.5 text-[13px] font-semibold text-[#B93A14]">✓ {label(id)}</button>
            ))}
          </div>
        </Group>
      )}
      <input type="search" aria-label="Search amenities" className={input} placeholder="Search amenities, e.g. parking" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="grid gap-2">
        {groups.map((g) => {
          const isOpen = !!term || open === g.group
          const n = g.items.filter((a) => ticked.includes(a.id)).length
          return (
            <section key={g.group} className="rounded-2xl border border-line">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen && !term ? null : g.group)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
                <span className="text-[15px] font-extrabold">{g.group}</span>
                <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">{n ? `${n} ticked` : ''}<ChevronDown size={18} className={isOpen ? 'rotate-180' : ''} aria-hidden /></span>
              </button>
              {isOpen && (
                <div className="grid gap-5 border-t border-[#EEF1F5] px-4 py-4">
                  <div className="flex flex-wrap gap-2">
                    {g.items.map((a) => {
                      const on = ticked.includes(a.id)
                      return (
                        <button key={a.id} type="button" aria-pressed={on} onClick={() => toggle(a.id)}
                          className={`min-h-9 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${on ? 'border-ember bg-[#FFF1EC] text-[#B93A14]' : 'border-line bg-white text-ink hover:border-navy'}`}>
                          {on ? '✓ ' : ''}{a.label}
                        </button>
                      )
                    })}
                  </div>
                  {!lite && g.items.filter((a) => ticked.includes(a.id) && (amenityDetails[a.id] || amenityForms[a.id])).map((a) => <Extra key={a.id} id={a.id} L={L} edit={edit} />)}
                </div>
              )}
            </section>
          )
        })}
      </div>
      {lite && <Note>This older hotel has no InnDesk listing, so only the amenity list can be changed.</Note>}
    </Panel>
  )
}

function Extra({ id, L, edit }: { id: string; L: Json; edit: SectionProps['edit'] }) {
  const det = amenityDetails[id]
  const form = amenityForms[id]
  const vals: Json = L.amenityDetails[id] ?? {}
  const entries: Json[] = L.amenityEntries[id] ?? []
  const setDet = (k: string, v: string | string[]) => edit((l) => { l.amenityDetails[id] = { ...(l.amenityDetails[id] ?? {}), [k]: v } })
  const setEntry = (i: number, k: string, v: unknown) => edit((l) => { l.amenityEntries[id][i] = { ...l.amenityEntries[id][i], values: { ...l.amenityEntries[id][i].values, [k]: v } } })
  return (
    <div className="grid gap-4 rounded-xl bg-[#F6F8FB] p-4">
      <strong className="text-sm font-extrabold">{label(id)}</strong>
      {det && (
        <div className="grid gap-3 md:grid-cols-2">
          {det.map((f) => f.type === 'select'
            ? <Field key={f.id} label={nice(f.label)}><Select label={`${label(id)} ${f.id}`} value={vals[f.id] as string} options={f.options} empty="Choose" onChange={(v) => setDet(f.id, v)} /></Field>
            : <div key={f.id} className="md:col-span-2"><Chips value={vals[f.id] as string[]} options={f.options} onChange={(v) => setDet(f.id, v)} /></div>)}
        </div>
      )}
      {form && (
        <>
          {entries.map((en, i) => (
            <div key={en.id} className="grid gap-4 rounded-xl border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <strong className="text-sm">{form.title} {i + 1}</strong>
                <button type="button" aria-label={`Remove ${form.title} ${i + 1}`} className="rounded-lg p-2 text-bad hover:bg-[#FDE3E1]" onClick={() => edit((l) => { l.amenityEntries[id].splice(i, 1) })}><Trash2 size={16} aria-hidden /></button>
              </div>
              {form.fields.map((f) => <FormInput key={f.id} f={f} v={en.values ?? {}} set={(k, v) => setEntry(i, k, v)} />)}
              <span className="text-xs font-medium text-muted">{(en.photoIds ?? []).length} photo{(en.photoIds ?? []).length === 1 ? '' : 's'} linked (owners add these in InnDesk).</span>
            </div>
          ))}
          <button type="button" className="gb inline-flex h-10 w-fit items-center gap-2 px-4 text-sm text-navy"
            onClick={() => edit((l) => { l.amenityEntries[id] = [...(l.amenityEntries[id] ?? []), { id: Math.random().toString(36).slice(2, 10), values: {}, photoIds: [] }] })}>
            <Plus size={16} aria-hidden /> Add {form.title.toLowerCase()}
          </button>
        </>
      )}
    </div>
  )
}

function FormInput({ f, v, set }: { f: FormField; v: Json; set: (k: string, v: unknown) => void }) {
  const lab = f.label + (f.optional ? ' (optional)' : '')
  switch (f.type) {
    case 'text': return <Field label={lab}><input className={input} value={v[f.id] ?? ''} onChange={(e) => set(f.id, e.target.value)} /></Field>
    case 'radio': return <Choice label={lab} value={v[f.id]} options={f.options.map((o) => [o, o])} onChange={(x) => set(f.id, x)} />
    case 'check':
    case 'chips': return <Chips label={lab} value={v[f.id]} options={f.options} onChange={(x) => set(f.id, x)} />
    case 'yesno': return <Choice label={lab} value={v[f.id] === true ? 'yes' : v[f.id] === false ? 'no' : v[f.id]} options={YES_NO} onChange={(x) => set(f.id, x === 'yes')} />
    case 'stepper': return <Field label={lab} className="max-w-xs"><NumberBox label={f.label} value={v[f.id]} onChange={(x) => set(f.id, x)} /></Field>
    case 'timing': {
      const t = v[f.id] ?? { open: '', close: '', off: [] }
      return (
        <Group title={lab}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Opening time"><Select label="Opening time" value={t.open} options={hours} empty="Choose" onChange={(x) => set(f.id, { ...t, open: x })} /></Field>
            <Field label="Closing time"><Select label="Closing time" value={t.close} options={hours} empty="Choose" onChange={(x) => set(f.id, { ...t, close: x })} /></Field>
          </div>
          <Chips label="Closed on" value={t.off} options={weekDays} onChange={(x) => set(f.id, { ...t, off: x })} />
        </Group>
      )
    }
    case 'depth': {
      const d = v[f.id] ?? { depth: '', shallow: false }
      return (
        <Group title={lab}>
          <Select label={f.label} value={d.depth} options={poolDepths} empty="Choose" onChange={(x) => set(f.id, { ...d, depth: x })} />
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#E4572E]" checked={!!d.shallow} onChange={(e) => set(f.id, { ...d, shallow: e.target.checked })} /> Has a shallow end</label>
        </Group>
      )
    }
    case 'group': return (
      <Group title={lab}>
        {f.parts.map((p) => <Chips key={p.id} label={p.label + (p.optional ? ' (optional)' : '')} value={v[p.id]} options={p.options} onChange={(x) => set(p.id, x)} />)}
      </Group>
    )
  }
}
