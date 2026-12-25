import { Plus, Trash2 } from 'lucide-react'
import { cancellationOptions, checkTimes, indianStates, timeLabel } from '../../inndesk/options'
import { policyGroups, type PolicyRule } from '../../inndesk/policyRules'
import type { Json } from '../../lib/edit'
import { area, Choice, Chips, Field, Group, input, Note, NumberBox, Panel, Select, Toggle, YES_NO, type SectionProps } from './kit'

const TYPES: Record<string, string[]> = {
  hotel: ['Hotel', 'Guest House', 'Serviced Apartment', 'Resort', 'Hostel', 'Bed & Breakfast', 'Capsule Hotel', 'Cruise', 'Inn', 'Lodge', 'Love Hotel', 'Motel', 'Resort Villa', 'Ryokan', 'Heritage Palace'],
  homestay: ['Apartment/Flat', 'Entire House', 'Villa', 'Bungalow', 'Homestay', 'Farm stay', 'Bed & Breakfast', 'Cabin', 'Chalet', 'Country House', 'Guest House', 'Haveli', 'Holiday Home', 'Townhouse', 'Cottage', 'Farmhouse', 'Beach Hut'],
  unique: ['Capsule Hotel', 'Castle', 'Cave House', 'Cruise', 'Dome House', 'Farm stay', 'Haveli', 'Holiday Park/Caravan Park', 'Houseboat', 'Igloo', 'Machiya', 'Ryokan', 'Tent', 'Tipi', 'Treehouse', 'Yurt', 'Luxury Camp', 'RV (Recreational Vehicle)', 'Dharamshala', 'Ashram'],
}
const CATEGORY: [string, string][] = [['hotel', 'Hotel-type'], ['homestay', 'Home-type'], ['unique', 'Unique stay']]
const YEAR = new Date().getFullYear()
const years = Array.from({ length: 120 }, (_, i) => String(YEAR - i))
const VEHICLES = ['Hatchback / Sedan', 'SUV', 'Tempo Traveller', 'Mini Bus']
const times = checkTimes.map((t) => [t, timeLabel(t)] as [string, string])
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length

export function Basics({ L, lite, edit, err }: SectionProps) {
  const b = L.basics
  const set = (k: string, v: unknown) => edit((l) => { l.basics[k] = v })
  const cat = b.category ?? 'hotel'
  return (
    <Panel title="Basic info" sub="Name, type and the description guests read on trpotels.com.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Property name (as on documents)" error={err('basics.name')}><input className={input} value={b.name} onChange={(e) => set('name', e.target.value)} /></Field>
        {!lite && <Field label="Name shown to guests" hint="Leave empty to use the property name."><input className={input} value={b.displayName ?? ''} onChange={(e) => set('displayName', e.target.value)} /></Field>}
        {!lite && <Field label="Kind of property"><Select label="Kind of property" value={cat} options={CATEGORY} onChange={(v) => set('category', v)} /></Field>}
        <Field label="Property type"><Select label="Property type" value={b.propertyType} options={TYPES[cat] ?? TYPES.hotel} onChange={(v) => set('propertyType', v)} empty="Choose" /></Field>
        <Field label="Star rating">
          <Select label="Star rating" value={b.stars ? String(b.stars) : '0'} options={[['0', 'Not rated'], ...[1, 2, 3, 4, 5].map((n) => [String(n), `${n} star`] as [string, string])]}
            onChange={(v) => edit((l) => { l.basics.stars = Number(v); l.basics.starsChosen = true })} />
        </Field>
        {!lite && (
          <>
            <Field label="Year built"><Select label="Year built" value={b.yearBuilt} options={years} empty="Choose" onChange={(v) => set('yearBuilt', v ? Number(v) : undefined)} /></Field>
            <Field label="Taking bookings since" error={err('basics.bookingSince')}><Select label="Taking bookings since" value={b.bookingSince} options={years} empty="Choose" onChange={(v) => set('bookingSince', v ? Number(v) : undefined)} /></Field>
            <Field label="Hotel chain or brand" hint="Leave empty if it’s independent."><input className={input} value={b.chain ?? ''} onChange={(e) => set('chain', e.target.value)} /></Field>
            <Field label="Number of floors"><NumberBox label="Number of floors" value={b.floors} onChange={(v) => set('floors', v)} /></Field>
          </>
        )}
      </div>
      {!lite && (
        <Group title="Channel manager" sub="Software the hotel uses to update rooms and prices on many websites at once.">
          <Choice value={b.channelManager == null ? undefined : b.channelManager ? 'yes' : 'no'} options={YES_NO} onChange={(v) => set('channelManager', v === 'yes')} />
          {b.channelManager && <Field label="Channel manager name" error={err('basics.channelManagerName')}><input className={input} value={b.channelManagerName ?? ''} onChange={(e) => set('channelManagerName', e.target.value)} /></Field>}
        </Group>
      )}
      <Field label="Description guests read" hint={`${words(b.description)} words. InnDesk asks owners for 100 to 500 words.`}>
        <textarea rows={8} className={area} value={b.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <Group title="Highlights" sub="Up to 4 short points shown at the top of the hotel page.">
        {[0, 1, 2, 3].map((i) => (
          <input key={i} aria-label={`Highlight ${i + 1}`} className={input} placeholder={`Highlight ${i + 1}`} value={b.highlights[i] ?? ''}
            onChange={(e) => edit((l) => { const h = [...(l.basics.highlights ?? [])]; h[i] = e.target.value; l.basics.highlights = h })} />
        ))}
      </Group>
    </Panel>
  )
}

export function Contact({ L, edit, err }: SectionProps) {
  const b = L.basics
  const set = (k: string, v: unknown) => edit((l) => { l.basics[k] = v })
  const digits = (v: string) => v.replace(/\D/g, '').slice(-10)
  return (
    <Panel title="Contact details" sub="Where guests and TRPOTELS reach the property. Booking emails for this hotel go to the email ID below.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Email ID" error={err('contact.email')}><input type="email" className={input} value={b.email} onChange={(e) => set('email', e.target.value.trim())} /></Field>
        <Field label="Mobile number" error={err('contact.phone')}><input inputMode="numeric" className={input} value={b.phone} onChange={(e) => set('phone', digits(e.target.value))} /></Field>
        <Field label="Landline (with STD code)"><input inputMode="tel" className={input} value={b.landline ?? ''} onChange={(e) => set('landline', e.target.value)} /></Field>
        <Field label="Customer care number shown to guests"><input inputMode="tel" className={input} value={b.customerCare ?? ''} onChange={(e) => set('customerCare', e.target.value)} /></Field>
      </div>
      <Group title="WhatsApp">
        <Choice value={b.whatsappSame === false ? 'other' : 'same'} options={[['same', 'Same as mobile number'], ['other', 'A different number']]} onChange={(v) => set('whatsappSame', v === 'same')} />
        {b.whatsappSame === false && <Field label="WhatsApp number" error={err('contact.whatsapp')}><input inputMode="numeric" className={input} value={b.whatsapp ?? ''} onChange={(e) => set('whatsapp', digits(e.target.value))} /></Field>}
      </Group>
      <Group title="More contacts" sub="Separate with commas.">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Other phone numbers"><input className={input} value={b.phoneList ?? ''} onChange={(e) => set('phoneList', e.target.value)} /></Field>
          <Field label="Other email IDs"><input className={input} value={b.emailList ?? ''} onChange={(e) => set('emailList', e.target.value)} /></Field>
          <Field label="Websites"><input className={input} value={b.websiteList ?? ''} onChange={(e) => set('websiteList', e.target.value)} /></Field>
        </div>
      </Group>
    </Panel>
  )
}

function Rule({ r, h, set }: { r: PolicyRule; h: Json; set: (id: string, v: string | string[]) => void }) {
  const v = h[r.id]
  let body
  if (r.kind === 'yn') body = <Choice label={r.q} value={v} options={YES_NO} onChange={(x) => set(r.id, x)} />
  else if (r.kind === 'yns') body = <Choice label={r.q} value={v} options={[...YES_NO, ['subject', 'Subject to availability']]} onChange={(x) => set(r.id, x)} />
  else if (r.kind === 'choice') body = <Choice label={r.q} value={v} options={(r.options ?? []).map((o) => [o, o])} onChange={(x) => set(r.id, x)} />
  else if (r.kind === 'multi') body = <Chips label={r.q} value={Array.isArray(v) ? v : []} options={r.options ?? []} onChange={(x) => set(r.id, x)} />
  else body = (
    <Field label={`${r.q} (₹ per person)`} className="max-w-xs">
      <input inputMode="numeric" className={input} value={v ?? ''} placeholder="Not offered" onChange={(e) => set(r.id, e.target.value.replace(/\D/g, ''))} />
    </Field>
  )
  return (
    <>
      {body}
      {r.follow && typeof v === 'string' && r.follow.when.includes(v) && <div className="border-l-4 border-[#EEF1F5] pl-4"><Rule r={r.follow.rule} h={h} set={set} /></div>}
    </>
  )
}

export function Rules({ L, edit }: SectionProps) {
  const h = L.policies.house ?? {}
  const set = (id: string, v: string | string[]) => edit((l) => {
    l.policies.house = { ...(l.policies.house ?? {}), [id]: v }
    if (v === '' || (Array.isArray(v) && !v.length)) delete l.policies.house[id]
  })
  return (
    <Panel title="Guest & house rules" sub="Who can book and stay (couples, age, ID proofs, visitors, pets, extra beds, infants, meals). These are InnDesk’s Property Rules; guests read them on the hotel page.">
      {policyGroups.map((g) => (
        <Group key={g.id} title={g.title} sub={g.intro}>
          {g.rules.map((r) => <Rule key={r.id} r={r} h={h} set={set} />)}
        </Group>
      ))}
    </Panel>
  )
}

export function Location({ L, lite, edit, err }: SectionProps) {
  const loc = L.location
  const set = (k: string, v: unknown) => edit((l) => { l.location[k] = v })
  const a = loc.access ?? {}
  const putA = (x: Json) => edit((l) => { l.location.access = { ...(l.location.access ?? {}), ...x } })
  const coord = (k: 'lat' | 'lng', t: string) => set(k, t.trim() === '' ? null : Number.isNaN(Number(t)) ? t : Number(t))
  return (
    <Panel title="Location & how to reach" sub="The address on the hotel page and the map pin guests navigate to.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={lite ? 'Full address' : 'Street address'} error={err('location.address')} className="md:col-span-2"><input className={input} value={loc.address} onChange={(e) => set('address', e.target.value)} /></Field>
        <Field label="Area / locality"><input className={input} value={loc.area} onChange={(e) => set('area', e.target.value)} /></Field>
        <Field label="City" error={err('location.city')}><input className={input} value={loc.city} onChange={(e) => set('city', e.target.value)} /></Field>
        {!lite && (
          <>
            <Field label="State"><Select label="State" value={loc.state} options={indianStates.map((x) => x.name)} empty="Choose" onChange={(v) => set('state', v)} /></Field>
            <Field label="Pin code" error={err('location.pincode')}><input inputMode="numeric" className={input} value={loc.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field>
          </>
        )}
        <Field label="Map latitude" error={err('location.lat')}><input inputMode="decimal" className={input} value={loc.lat ?? ''} onChange={(e) => coord('lat', e.target.value)} /></Field>
        <Field label="Map longitude"><input inputMode="decimal" className={input} value={loc.lng ?? ''} onChange={(e) => coord('lng', e.target.value)} /></Field>
      </div>
      {loc.lat != null && loc.lng != null && loc.lat !== '' && (
        <a className="text-sm font-bold" href={`https://www.google.com/maps?q=${encodeURIComponent(loc.lat)},${encodeURIComponent(loc.lng)}`} target="_blank" rel="noreferrer">Check this pin on Google Maps</a>
      )}
      {!lite && (
        <>
          <Group title="Nearby landmarks" sub="The first one shows under the hotel name, e.g. “1.2 km from Gwalior Railway Station”.">
            {(loc.landmarks as Json[]).map((m, i) => (
              <div key={i} className="grid grid-cols-[1fr_160px_auto] gap-2">
                <input aria-label={`Landmark ${i + 1} name`} className={input} placeholder="Landmark name" value={m.name} onChange={(e) => edit((l) => { l.location.landmarks[i].name = e.target.value })} />
                <input aria-label={`Landmark ${i + 1} distance`} className={input} placeholder="e.g. 1.2 km" value={m.distance} onChange={(e) => edit((l) => { l.location.landmarks[i].distance = e.target.value })} />
                <button type="button" aria-label={`Remove landmark ${i + 1}`} className="rounded-lg p-2 text-bad hover:bg-[#FDE3E1]" onClick={() => edit((l) => { l.location.landmarks.splice(i, 1) })}><Trash2 size={16} aria-hidden /></button>
              </div>
            ))}
            <button type="button" className="gb inline-flex h-10 w-fit items-center gap-2 px-4 text-sm text-navy" onClick={() => edit((l) => { l.location.landmarks.push({ name: '', distance: '' }) })}><Plus size={16} aria-hidden /> Add landmark</button>
          </Group>
          <Group title="How to reach">
            <Choice label="Can a vehicle reach the entrance?" value={a.toEntrance} options={[['yes', 'Yes, all the way to the entrance'], ['no', 'No, guests walk from a drop-off point']]} onChange={(v) => putA({ toEntrance: v })} />
            {a.toEntrance === 'no' && <Field label="Walk from the drop-off point (metres)" className="max-w-xs"><NumberBox label="Walk from the drop-off point" value={a.dropOffMetres} onChange={(v) => putA({ dropOffMetres: v })} /></Field>}
            <Choice label="Which vehicles can reach?" value={a.vehicles} options={[['all', 'All vehicle types'], ['selected', 'Only some']]} onChange={(v) => putA(v === 'all' ? { vehicles: v, types: [] } : { vehicles: v })} />
            {a.vehicles === 'selected' && <Chips value={a.types} options={VEHICLES} onChange={(v) => putA({ types: v })} />}
            <Field label="Directions for guests" error={err('location.directions')} hint={`${(loc.directions ?? '').length} of 100 to 1200 characters.`}>
              <textarea rows={5} maxLength={1200} className={area} value={loc.directions ?? ''} onChange={(e) => set('directions', e.target.value)} />
            </Field>
          </Group>
        </>
      )}
    </Panel>
  )
}

export function Policies({ L, lite, edit }: SectionProps) {
  const p = L.policies
  const set = (k: string, v: unknown) => edit((l) => { l.policies[k] = v })
  const ages = Array.from({ length: 18 }, (_, i) => String(i))
  return (
    <Panel title="Policies" sub="Check-in, cancellation, payment and children.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Check-in time"><Select label="Check-in time" value={p.checkIn} options={times} onChange={(v) => set('checkIn', v)} /></Field>
        <Field label="Check-out time"><Select label="Check-out time" value={p.checkOut} options={times} onChange={(v) => set('checkOut', v)} /></Field>
      </div>
      <Group title="Cancellation">
        <Choice value={p.cancellation} options={cancellationOptions.map((o) => [o.id, o.label])} onChange={(v) => set('cancellation', v)} />
        {!lite && <Toggle label="24-hour grace window" hint="Free cancellation for 24 hours on non-refundable bookings made 7+ days before check-in." checked={!!p.grace} onChange={(v) => set('grace', v)} />}
      </Group>
      <Group title="Payment & booking">
        <Toggle label="Guests can pay at the hotel" checked={p.payAtHotel !== false} onChange={(v) => set('payAtHotel', v)} />
        {lite && <Toggle label="Couple friendly" checked={!!p.coupleFriendly} onChange={(v) => set('coupleFriendly', v)} />}
        {!lite && (
          <>
            <Toggle label="Free date change after booking" checked={!!p.allowDateChange} onChange={(v) => set('allowDateChange', v)} />
            <Toggle label="Free guest-name change after booking" checked={!!p.allowNameChange} onChange={(v) => set('allowNameChange', v)} />
          </>
        )}
      </Group>
      {!lite && (
        <>
          <Group title="Children & extra beds">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Infants (free, no bed) up to age"><Select label="Infant age" value={p.infantAge ?? ''} options={ages.slice(0, 6)} empty="Not set" onChange={(v) => set('infantAge', v === '' ? undefined : Number(v))} /></Field>
              <Field label="Free stay sharing beds up to age"><Select label="Free stay age" value={String(p.childrenFreeAge ?? 0)} options={ages.map((a) => [a, a === '0' ? 'No free stay' : `${a} years`] as [string, string])} onChange={(v) => set('childrenFreeAge', Number(v))} /></Field>
              <Field label="Charged as adult above age"><Select label="Child max age" value={p.childMaxAge ?? ''} options={ages} empty="Not set" onChange={(v) => set('childMaxAge', v === '' ? undefined : Number(v))} /></Field>
              <Field label="Extra bed price per night (₹)" hint="0 = extra beds not available."><NumberBox label="Extra bed price" value={p.extraBed ?? 0} onChange={(v) => set('extraBed', v ?? 0)} /></Field>
            </div>
          </Group>
          <Group title="Other house rules" sub="Extra rules in the hotel’s own words, one per line. Rules you type here show to guests straight away.">
            {(p.rules as string[]).map((r, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] gap-2">
                <input aria-label={`House rule ${i + 1}`} className={input} value={r} onChange={(e) => edit((l) => { l.policies.rules[i] = e.target.value })} />
                <button type="button" aria-label={`Remove house rule ${i + 1}`} className="rounded-lg p-2 text-bad hover:bg-[#FDE3E1]" onClick={() => edit((l) => { l.policies.rules.splice(i, 1) })}><Trash2 size={16} aria-hidden /></button>
              </div>
            ))}
            {p.rulesReview?.status === 'pending' && <Note tone="warn">The owner’s house rules are waiting for review and don’t show to guests yet. Saving a change to them here approves them.</Note>}
            <button type="button" className="gb inline-flex h-10 w-fit items-center gap-2 px-4 text-sm text-navy" onClick={() => edit((l) => { l.policies.rules.push('') })}><Plus size={16} aria-hidden /> Add a rule</button>
          </Group>
        </>
      )}
    </Panel>
  )
}

const INCLUSIONS = ['Welcome drink', 'Complimentary breakfast', 'Early check-in (subject to availability)', 'Late checkout (subject to availability)', 'Airport / station pickup', 'Airport / station drop', 'Evening snacks', 'Discount on food & beverages', 'Spa discount', 'Free laundry (2 pieces)', 'Room upgrade (subject to availability)', 'Sightseeing tour', 'Other']
const today = () => new Date().toISOString().slice(0, 10)

export function Inclusions({ L, edit }: SectionProps) {
  const list = L.inclusions as Json[]
  const rooms = L.rooms as Json[]
  return (
    <Panel title={`Inclusions · ${list.length}`} sub="Free extras guests get with their booking, for every room or only some."
      right={<button type="button" className="gb inline-flex h-11 items-center gap-2 px-4 text-sm text-navy"
        onClick={() => edit((l) => { l.inclusions.push({ id: Math.random().toString(36).slice(2, 10), kind: INCLUSIONS[0], detail: '', roomIds: [], from: today(), active: true, createdAt: new Date().toISOString() }) })}>
        <Plus size={16} aria-hidden /> Add inclusion</button>}>
      {list.length === 0 && <Note>No inclusions yet.</Note>}
      {list.map((x, i) => (
        <div key={x.id} className="grid gap-4 rounded-2xl border border-line p-4">
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
            <Field label="Inclusion"><Select label="Inclusion" value={x.kind} options={INCLUSIONS} onChange={(v) => edit((l) => { l.inclusions[i].kind = v })} /></Field>
            <Field label="Details"><input className={input} value={x.detail} onChange={(e) => edit((l) => { l.inclusions[i].detail = e.target.value })} /></Field>
            <button type="button" aria-label={`Remove inclusion ${i + 1}`} className="self-end rounded-lg p-3 text-bad hover:bg-[#FDE3E1]" onClick={() => edit((l) => { l.inclusions.splice(i, 1) })}><Trash2 size={16} aria-hidden /></button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="From"><input type="date" className={input} value={x.from} onChange={(e) => edit((l) => { l.inclusions[i].from = e.target.value })} /></Field>
            <Field label="Till (optional)"><input type="date" className={input} value={x.to ?? ''} onChange={(e) => edit((l) => { l.inclusions[i].to = e.target.value || undefined })} /></Field>
            <Toggle label="Active" checked={x.active !== false} onChange={(v) => edit((l) => { l.inclusions[i].active = v })} />
          </div>
          <Chips label="Rooms (none ticked = every room)" value={(x.roomIds as string[]).map((id) => rooms.find((r) => r.id === id)?.name).filter(Boolean)} options={rooms.map((r) => r.name)}
            onChange={(names) => edit((l) => { l.inclusions[i].roomIds = l.rooms.filter((r: Json) => names.includes(r.name)).map((r: Json) => r.id) })} />
        </div>
      ))}
    </Panel>
  )
}

export function Finance({ L, edit, err }: SectionProps) {
  const g = L.legal
  const set = (k: string, v: unknown) => edit((l) => { l.legal[k] = v })
  return (
    <Panel title="Tax & bank" sub="Used on invoices and for GST / TCS. Payouts go to the bank account below.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Legal / business name" className="md:col-span-2"><input className={input} value={g.legalName ?? ''} onChange={(e) => set('legalName', e.target.value)} /></Field>
      </div>
      <Group title="GST">
        <Choice label="Does the property have a GSTIN?" value={g.hasGstin == null ? (g.gstin ? 'yes' : undefined) : g.hasGstin ? 'yes' : 'no'} options={YES_NO} onChange={(v) => set('hasGstin', v === 'yes')} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="GSTIN" error={err('finance.gstin')}><input className={`${input} uppercase`} value={g.gstin ?? ''} onChange={(e) => set('gstin', e.target.value)} /></Field>
          <Field label="PAN" error={err('finance.pan')}><input className={`${input} uppercase`} value={g.pan ?? ''} onChange={(e) => set('pan', e.target.value)} /></Field>
        </div>
      </Group>
      <Group title="MSME">
        <Choice label="Is the business registered as MSME (Udyam)?" value={g.msme == null ? undefined : g.msme ? 'yes' : 'no'} options={YES_NO} onChange={(v) => set('msme', v === 'yes')} />
        {g.msme && <Field label="Udyam number" error={err('finance.udyam')} className="max-w-md"><input className={`${input} uppercase`} value={g.udyam ?? ''} onChange={(e) => set('udyam', e.target.value)} /></Field>}
      </Group>
      <Group title="Bank account for payouts" sub="Only the owner can change this in InnDesk, because a new account must pass the ₹1 bank check before money is sent to it.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Account holder"><input className={input} value={g.payoutName ?? ''} disabled /></Field>
          <Field label="Bank"><input className={input} value={g.bankName ?? ''} disabled /></Field>
          <Field label="IFSC"><input className={input} value={g.ifsc ?? ''} disabled /></Field>
          <Field label="Account number"><input className={input} value={g.accountLast4 ? `•••• ${g.accountLast4}` : ''} disabled /></Field>
        </div>
      </Group>
    </Panel>
  )
}
