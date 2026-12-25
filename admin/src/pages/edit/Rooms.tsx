import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { bathCatalog, bedCatalog, mealPlans, multiRoomTypes, roomAmenities, roomTypes, roomViews, SHARED_BATH } from '../../inndesk/options'
import { autoOccupancy, bedsOf, bedSummary, isMulti, newRoom, roomCounts, syncRoom, type Json } from '../../lib/edit'
import { Chips, Choice, Field, Group, input, Note, NumberBox, Panel, Select, Toggle, YES_NO, type SectionProps } from './kit'

const TABS = [
  ['details', 'Room details'],
  ['beds', 'Beds & guests'],
  ['bath', 'Bathrooms'],
  ['rates', 'Meal plan & price'],
  ['extras', 'In the room & photo'],
] as const
type Tab = (typeof TABS)[number][0]
const OCC: [string, string][] = [['baseAdults', 'Base adults'], ['maxAdults', 'Max adults'], ['baseChildren', 'Base children'], ['maxChildren', 'Max children'], ['maxOccupancy', 'Max guests in all']]
const inr = (n: unknown) => `₹${Number(n || 0).toLocaleString('en-IN')}`

export default function Rooms(props: SectionProps & { roomErr: (i: number) => string | undefined }) {
  const { L, lite, edit, roomErr } = props
  const rooms = L.rooms as Json[]
  const [sel, setSel] = useState(0)
  const [tab, setTab] = useState<Tab>('details')
  const i = Math.min(sel, rooms.length - 1)
  const r = rooms[i]
  /** Change the open room; InnDesk's linked fields (bed summary, occupancy, sq ft…) follow. */
  const put = (x: Json) => edit((l) => { l.rooms[i] = syncRoom(l.rooms[i], x) })

  return (
    <Panel title={`Rooms & prices · ${rooms.length}`} sub="Each room type, its beds, bathrooms, meal plan, price and how many rooms are for sale."
      right={!lite && (
        <button type="button" className="gb inline-flex h-11 items-center gap-2 px-4 text-sm text-navy"
          onClick={() => { edit((l) => { l.rooms.push(newRoom()) }); setSel(rooms.length); setTab('details') }}><Plus size={16} aria-hidden /> Add room type</button>
      )}>
      {rooms.length === 0 ? <Note>No room types yet.</Note> : (
        <>
          <div role="tablist" aria-label="Room types" className="flex flex-wrap gap-2">
            {rooms.map((x, j) => (
              <button key={x.id} type="button" role="tab" aria-selected={j === i} onClick={() => setSel(j)}
                className={`rounded-2xl border px-4 py-2.5 text-left ${j === i ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy'}`}>
                <span className="block text-sm font-extrabold">{x.name || 'New room'}{roomErr(j) ? ' ⚠' : ''}</span>
                <span className={`block text-xs font-semibold ${j === i ? 'text-white/80' : 'text-muted'}`}>{inr(x.price)} · {x.count ?? 0} rooms{x.inactive ? ' · hidden' : ''}</span>
              </button>
            ))}
          </div>
          {roomErr(i) && <p role="alert" className="m-0 text-sm font-semibold text-bad">{roomErr(i)}</p>}

          {lite ? <LiteRoom r={r} put={put} /> : (
            <>
              <div role="tablist" aria-label="Room sections" className="flex flex-wrap gap-1 border-b border-[#EEF1F5]">
                {TABS.map(([k, t]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`-mb-px border-b-[3px] px-3 py-2.5 text-[13.5px] font-bold ${tab === k ? 'border-ember text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{t}</button>
                ))}
              </div>
              {tab === 'details' && <Details r={r} put={put} />}
              {tab === 'beds' && <Beds r={r} put={put} />}
              {tab === 'bath' && <Baths r={r} put={put} />}
              {tab === 'rates' && <Rates r={r} put={put} />}
              {tab === 'extras' && <Extras r={r} put={put} photos={(L.photos as Json[])} />}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF1F5] pt-4">
                <Toggle label="On sale to guests" hint="Untick to hide this room type without deleting it." checked={!r.inactive} onChange={(v) => put({ inactive: !v })} />
                <button type="button" className="gb inline-flex h-10 items-center gap-2 px-4 text-sm text-bad"
                  onClick={() => { if (confirm(`Delete the room type “${r.name || 'New room'}”? Bookings already made stay as they are.`)) { edit((l) => { l.rooms.splice(i, 1) }); setSel(Math.max(0, i - 1)) } }}>
                  <Trash2 size={16} aria-hidden /> Delete room type
                </button>
              </div>
            </>
          )}
        </>
      )}
    </Panel>
  )
}

type RoomProps = { r: Json; put: (x: Json) => void }

function LiteRoom({ r, put }: RoomProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Room name"><input className={input} value={r.name} onChange={(e) => put({ name: e.target.value })} /></Field>
      <Field label="Price per night before GST (₹)"><NumberBox label="Price" value={r.price} onChange={(v) => put({ price: v ?? 0 })} /></Field>
      <Field label="MRP (₹)" hint="Shown struck through when higher than the price."><NumberBox label="MRP" value={r.mrp} placeholder="Same as price" onChange={(v) => put({ mrp: v })} /></Field>
      <Field label="Rooms of this type"><NumberBox label="Rooms of this type" value={r.count} onChange={(v) => put({ count: v ?? 0 })} /></Field>
      <Field label="Most guests per room"><NumberBox label="Most guests" min={1} value={r.maxGuests} onChange={(v) => put({ maxGuests: v ?? 1 })} /></Field>
    </div>
  )
}

function Details({ r, put }: RoomProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Room name guests see"><input className={input} value={r.name} onChange={(e) => put({ name: e.target.value })} /></Field>
      <Field label="Room type">
        <Select label="Room type" value={r.roomType} options={roomTypes} empty="Choose"
          onChange={(v) => put(multiRoomTypes.includes(v) ? { roomType: v } : { roomType: v, bedrooms: 1, livingRooms: 0, beds: { bedrooms: [bedsOf(r).bedrooms[0]], living: [] } })} />
      </Field>
      <Field label="View"><Select label="View" value={r.view} options={roomViews} empty="Choose" onChange={(v) => put({ view: v })} /></Field>
      <div className="grid grid-cols-[1fr_110px] gap-2">
        <Field label="Room size"><NumberBox label="Room size" value={r.size ?? r.sizeSqft} onChange={(v) => put({ size: v, sizeUnit: r.sizeUnit ?? 'sqft' })} /></Field>
        <Field label="Unit"><Select label="Size unit" value={r.sizeUnit ?? 'sqft'} options={[['sqft', 'sq ft'], ['sqm', 'sq m']]} onChange={(v) => put({ sizeUnit: v, size: r.size ?? r.sizeSqft })} /></Field>
      </div>
      <Field label="Rooms of this type"><NumberBox label="Rooms of this type" value={r.count} onChange={(v) => put({ count: v ?? 0 })} /></Field>
      <Field label="About this room (optional)" className="md:col-span-2"><textarea rows={3} className="w-full resize-y rounded-xl border border-line bg-white p-3 text-sm font-medium" value={r.description ?? ''} onChange={(e) => put({ description: e.target.value })} /></Field>
    </div>
  )
}

function Beds({ r, put }: RoomProps) {
  const b = bedsOf(r)
  const c = roomCounts(r)
  const occ = r.occupancy ?? autoOccupancy(r)
  const setBeds = (kind: 'bedrooms' | 'living', at: number, lines: Json[]) => {
    const next = { bedrooms: b.bedrooms.map((x) => [...x]), living: b.living.map((x) => [...x]) }
    next[kind][at] = lines
    put({ beds: next })
  }
  const block = (kind: 'bedrooms' | 'living', at: number, title: string) => {
    const lines = b[kind][at]
    return (
      <Group key={`${kind}${at}`} title={title}>
        {lines.map((x, k) => (
          <div key={k} className="grid grid-cols-[1fr_110px_auto] gap-2">
            <Select label={`${title} bed ${k + 1} type`} value={x.type} empty="Bed type" options={bedCatalog.map((d) => [d.name, `${d.name} (${d.size})`] as [string, string])}
              onChange={(v) => setBeds(kind, at, lines.map((y, j) => (j === k ? { type: v, count: y.count || 1 } : y)))} />
            <NumberBox label={`${title} bed ${k + 1} count`} value={x.count} onChange={(v) => setBeds(kind, at, lines.map((y, j) => (j === k ? { ...y, count: v ?? 0 } : y)))} />
            <button type="button" aria-label={`Remove ${title} bed ${k + 1}`} disabled={lines.length === 1} className="rounded-lg p-2 text-bad hover:bg-[#FDE3E1] disabled:opacity-30"
              onClick={() => setBeds(kind, at, lines.filter((_, j) => j !== k))}><Trash2 size={16} aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="gb inline-flex h-9 w-fit items-center gap-2 px-3 text-[13px] text-navy" onClick={() => setBeds(kind, at, [...lines, { type: '', count: 1 }])}><Plus size={15} aria-hidden /> Add another bed type</button>
      </Group>
    )
  }
  return (
    <div className="grid gap-6">
      {isMulti(r) && (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Bedrooms"><NumberBox label="Bedrooms" min={1} value={c.bedrooms} onChange={(v) => put({ bedrooms: v ?? 1 })} /></Field>
          <Field label="Living rooms"><NumberBox label="Living rooms" value={c.living} onChange={(v) => put({ livingRooms: v ?? 0 })} /></Field>
        </div>
      )}
      {b.bedrooms.map((_, k) => block('bedrooms', k, isMulti(r) ? `Bedroom ${k + 1}` : 'Beds in the room'))}
      {b.living.map((_, k) => block('living', k, `Living room ${k + 1}`))}
      <Note>Shown to guests as: <strong>{bedSummary(r) || '—'}</strong></Note>
      <Group title="Extra bed">
        <Choice label="Can an extra bed be added?" value={r.extraBed == null ? undefined : r.extraBed ? 'yes' : 'no'} options={YES_NO} onChange={(v) => put({ extraBed: v === 'yes', extraBedMax: v === 'yes' ? r.extraBedMax || 1 : 0 })} />
        {r.extraBed && <Field label="Most extra beds" className="max-w-xs"><NumberBox label="Most extra beds" min={1} value={r.extraBedMax} onChange={(v) => put({ extraBedMax: v ?? 1 })} /></Field>}
      </Group>
      <Group title="Guests per room" sub={r.occupancyManual ? 'Set by hand.' : 'Worked out from the beds. Change a number to set it by hand.'}>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {OCC.map(([k, t]) => (
            <Field key={k} label={t}><NumberBox label={t} value={occ[k]} onChange={(v) => put({ occupancy: { ...occ, [k]: Math.min(20, v ?? 0) }, occupancyManual: true })} /></Field>
          ))}
        </div>
        {r.occupancyManual && <button type="button" className="w-fit text-sm font-bold text-navy underline" onClick={() => put({ occupancyManual: false })}>Work it out from the beds again</button>}
      </Group>
    </div>
  )
}

function Baths({ r, put }: RoomProps) {
  const baths: Json[] = r.baths?.length ? r.baths : [{ type: '', attached: 'Bedroom 1' }]
  const c = roomCounts(r)
  const where = [...Array.from({ length: c.bedrooms }, (_, k) => `Bedroom ${k + 1}`), ...Array.from({ length: c.living }, (_, k) => `Living Room ${k + 1}`), SHARED_BATH]
  const set = (list: Json[]) => put({ baths: list })
  return (
    <Group title="Bathrooms" sub="Each bathroom, its type and the room it is attached to.">
      {baths.map((x, k) => (
        <div key={k} className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
          <Select label={`Bathroom ${k + 1} type`} value={x.type} empty="Bathroom type" options={bathCatalog.map((d) => [d.name, `${d.name} (${d.size})`] as [string, string])} onChange={(v) => set(baths.map((y, j) => (j === k ? { ...y, type: v } : y)))} />
          <Select label={`Bathroom ${k + 1} attached to`} value={x.attached} options={where} onChange={(v) => set(baths.map((y, j) => (j === k ? { ...y, attached: v } : y)))} />
          <button type="button" aria-label={`Remove bathroom ${k + 1}`} disabled={baths.length === 1} className="rounded-lg p-2 text-bad hover:bg-[#FDE3E1] disabled:opacity-30" onClick={() => set(baths.filter((_, j) => j !== k))}><Trash2 size={16} aria-hidden /></button>
        </div>
      ))}
      <button type="button" className="gb inline-flex h-9 w-fit items-center gap-2 px-3 text-[13px] text-navy" onClick={() => set([...baths, { type: '', attached: 'Bedroom 1' }])}><Plus size={15} aria-hidden /> Add bathroom</button>
    </Group>
  )
}

function Rates({ r, put }: RoomProps) {
  const occ = r.occupancy ?? autoOccupancy(r)
  const plans: Json[] = r.ratePlans ?? []
  const setPlans = (p: Json[]) => put({ ratePlans: p })
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Meal plan"><Select label="Meal plan" value={r.mealPlan ?? mealPlans[0]} options={mealPlans} onChange={(v) => put({ mealPlan: v })} /></Field>
        <div />
        <Field label={`Price per night before GST (₹), for ${occ.baseAdults || 1} adult${occ.baseAdults === 1 ? '' : 's'}`}><NumberBox label="Price per night" value={r.price} onChange={(v) => put({ price: v ?? 0 })} /></Field>
        <Field label="MRP (₹)" hint="Shown struck through when higher than the price."><NumberBox label="MRP" value={r.mrp} placeholder="Same as price" onChange={(v) => put({ mrp: v })} /></Field>
        {occ.maxAdults > occ.baseAdults && <Field label="Extra adult charge (₹ per night)"><NumberBox label="Extra adult charge" value={r.extraAdultCharge} onChange={(v) => put({ extraAdultCharge: v })} /></Field>}
        {occ.maxChildren > occ.baseChildren && <Field label="Paid child charge (₹ per night)"><NumberBox label="Paid child charge" value={r.childCharge} onChange={(v) => put({ childCharge: v })} /></Field>}
        <Field label="On sale from"><input type="date" className={input} value={r.saleFrom ?? ''} onChange={(e) => put({ saleFrom: e.target.value || undefined })} /></Field>
        <Field label="On sale till"><input type="date" className={input} value={r.saleTo ?? ''} onChange={(e) => put({ saleTo: e.target.value || undefined })} /></Field>
      </div>
      <Group title="Other rate plans" sub="Extra prices for the same room with a different meal plan.">
        {plans.map((p, k) => (
          <div key={p.id} className="grid gap-2 md:grid-cols-[1fr_1fr_140px_auto_auto] md:items-center">
            <input aria-label={`Rate plan ${k + 1} name`} className={input} placeholder="Plan name" value={p.name} onChange={(e) => setPlans(plans.map((y, j) => (j === k ? { ...y, name: e.target.value } : y)))} />
            <Select label={`Rate plan ${k + 1} meal plan`} value={p.mealPlan} options={mealPlans} onChange={(v) => setPlans(plans.map((y, j) => (j === k ? { ...y, mealPlan: v } : y)))} />
            <NumberBox label={`Rate plan ${k + 1} price`} value={p.price} onChange={(v) => setPlans(plans.map((y, j) => (j === k ? { ...y, price: v ?? 0 } : y)))} />
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#E4572E]" checked={p.active !== false} onChange={(e) => setPlans(plans.map((y, j) => (j === k ? { ...y, active: e.target.checked } : y)))} /> Active</label>
            <button type="button" aria-label={`Remove rate plan ${k + 1}`} className="rounded-lg p-2 text-bad hover:bg-[#FDE3E1]" onClick={() => setPlans(plans.filter((_, j) => j !== k))}><Trash2 size={16} aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="gb inline-flex h-9 w-fit items-center gap-2 px-3 text-[13px] text-navy"
          onClick={() => setPlans([...plans, { id: Math.random().toString(36).slice(2, 8), name: '', mealPlan: mealPlans[1], price: r.price || 0, active: true }])}><Plus size={15} aria-hidden /> Add rate plan</button>
      </Group>
      <Note>Date-wise prices and rooms open each night are set in InnDesk’s Rates &amp; Inventory calendar.</Note>
    </div>
  )
}

function Extras({ r, put, photos }: RoomProps & { photos: Json[] }) {
  const roomPhotos = photos.filter((p) => p.tag === 'Room')
  const list = roomPhotos.length ? roomPhotos : photos
  return (
    <div className="grid gap-6">
      <Chips label="In the room" value={r.amenities} options={[...new Set([...roomAmenities, ...(r.amenities ?? [])])]} onChange={(v) => put({ amenities: v })} />
      <Group title="Photo for this room type" sub={roomPhotos.length ? 'Photos tagged “Room”.' : 'No photo is tagged “Room” yet, so all photos are shown.'}>
        <div role="radiogroup" aria-label="Room photo" className="flex flex-wrap gap-2">
          <button type="button" role="radio" aria-checked={!r.photoId} onClick={() => put({ photoId: undefined })}
            className={`flex h-20 w-28 items-center justify-center rounded-xl border-2 text-xs font-bold ${!r.photoId ? 'border-ember' : 'border-line'}`}>No photo</button>
          {list.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={r.photoId === p.id} aria-label={`Use photo ${photos.indexOf(p) + 1}`} onClick={() => put({ photoId: p.id })}
              className={`overflow-hidden rounded-xl border-2 p-0 ${r.photoId === p.id ? 'border-ember' : 'border-transparent'}`}>
              <img src={p.url} alt="" loading="lazy" className="block h-20 w-28 object-cover" />
            </button>
          ))}
        </div>
      </Group>
    </div>
  )
}
