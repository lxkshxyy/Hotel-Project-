import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, ImagePlus, Star, Trash2 } from 'lucide-react'
import { useAdmin } from '../context/Admin'
import { listingFor, ownerFor } from '../lib/data'
import { changes, formFrom, saveHotel, uploadPhoto, validate, type HotelForm, type PhotoForm, type RoomForm } from '../lib/edit'
import { Card, Empty, PageHead } from '../components/ui'

const TAGS = ['Exterior', 'Lobby', 'Room', 'Bathroom', 'Dining', 'Other']
const TYPES = ['Hotel', 'Guest House', 'Homestay', 'Resort', 'Apartment', 'Hostel', 'Villa', 'Lodge']
const input = 'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink'

export default function EditHotel() {
  const { slug } = useParams()
  const { data } = useAdmin()
  const d = data!
  const hotel = d.hotels.find((h) => h.slug === slug)
  if (!hotel) return <Card><Empty>This hotel was not found. <Link to="/hotels">Back to all hotels</Link></Empty></Card>
  return <Editor key={hotel.slug + hotel.updatedAt} slug={hotel.slug} />
}

function Editor({ slug }: { slug: string }) {
  const { data, reload } = useAdmin()
  const d = data!
  const nav = useNavigate()
  const hotel = d.hotels.find((h) => h.slug === slug)!
  const listing = listingFor(hotel, d)
  const owner = ownerFor(hotel, d)
  const before = useMemo(() => formFrom(hotel, listing), [hotel, listing])
  const [f, setF] = useState<HotelForm>(before)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [err, setErr] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const errors = validate(f, !!listing)
  const what = changes(before, f)
  const show = (k: string) => (tried ? errors[k] : undefined)
  const set = <K extends keyof HotelForm>(k: K, v: HotelForm[K]) => { setF((x) => ({ ...x, [k]: v })); setSaved(false) }
  const setRoom = (i: number, k: keyof RoomForm, v: string) => set('rooms', f.rooms.map((r, j) => (j === i ? { ...r, [k]: v } : r)))

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return
    setErr(null)
    setUploading(files.length)
    const added: PhotoForm[] = []
    for (const file of Array.from(files)) {
      try {
        added.push(await uploadPhoto(file, slug))
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'A photo could not be uploaded.')
      }
      setUploading((n) => n - 1)
    }
    setF((x) => ({ ...x, photos: [...x.photos, ...added] }))
    setSaved(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function save() {
    setTried(true)
    setErr(null)
    if (Object.keys(errors).length) return setErr('Fix the fields marked in red, then save again.')
    setBusy(true)
    try {
      await saveHotel(hotel, listing, before, f)
      await reload()
      setSaved(true)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }

  const saveBtn = (
    <button type="button" className="gp h-12 px-7 text-[15px]" disabled={busy || uploading > 0 || what.length === 0} onClick={() => void save()}>
      {busy ? 'Saving…' : uploading ? 'Uploading photos…' : 'Save changes'}
    </button>
  )

  return (
    <>
      <div>
        <Link to={`/approvals/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold no-underline"><ArrowLeft size={16} aria-hidden /> Back to review</Link>
      </div>
      <PageHead title={`Edit ${hotel.name}`} sub={<>Changes show on trpotels.com straight away{listing ? ' and in the owner’s InnDesk' : ''}. {owner?.fullName ? `Listing owner: ${owner.fullName}.` : ''}</>} right={saveBtn} />

      {(err || saved) && (
        <p role={err ? 'alert' : 'status'} className={`card m-0 p-4 text-sm font-semibold ${err ? 'border-[#F4B4AE] bg-[#FFF4F3] text-bad' : 'border-[#A6E0BF] bg-[#F1FBF5] text-good'}`}>
          {err ?? 'Saved. trpotels.com now shows the new details.'}
        </p>
      )}

      <Card title={`Photos · ${f.photos.length}`} right={
        <button type="button" className="gb inline-flex h-11 items-center gap-2 px-4 text-sm text-navy" onClick={() => fileRef.current?.click()} disabled={uploading > 0}>
          <ImagePlus size={17} aria-hidden /> {uploading ? `Uploading ${uploading}…` : 'Add photos'}
        </button>}>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void addPhotos(e.target.files)} />
        <p className="m-0 px-[18px] pb-3 text-[13px] font-medium text-muted">The first photo is the cover on trpotels.com. Guests should see at least 10 clear photos.</p>
        {f.photos.length === 0 ? <Empty>No photos yet.</Empty> : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3 px-[18px] pb-5">
            {f.photos.map((p, i) => (
              <li key={p.id + i} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="relative">
                  <img src={p.url} alt={`Photo ${i + 1}`} loading="lazy" className="block h-28 w-full object-cover" />
                  {i === 0 && <span className="chip absolute top-2 left-2 bg-ember text-white">Cover</span>}
                </div>
                <div className="flex flex-wrap items-center gap-1 p-2">
                  <select aria-label={`Photo ${i + 1} type`} value={p.tag} onChange={(e) => set('photos', f.photos.map((x, j) => (j === i ? { ...x, tag: e.target.value } : x)))}
                    className="mb-1 h-9 w-full rounded-lg border border-line bg-white px-2 text-xs font-semibold">
                    {TAGS.map((t) => <option key={t}>{t}</option>)}
                  </select>
                  {i > 0 && (
                    <button type="button" title="Make cover photo" aria-label={`Make photo ${i + 1} the cover`} className="rounded-lg p-2 text-navy hover:bg-[#EEF1F6]"
                      onClick={() => set('photos', [p, ...f.photos.filter((_, j) => j !== i)])}><Star size={15} aria-hidden /></button>
                  )}
                  {i > 1 && (
                    <button type="button" title="Move left" aria-label={`Move photo ${i + 1} left`} className="rounded-lg p-2 text-navy hover:bg-[#EEF1F6]"
                      onClick={() => { const a = [...f.photos]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('photos', a) }}><ArrowUp size={15} className="-rotate-90" aria-hidden /></button>
                  )}
                  <button type="button" title="Remove photo" aria-label={`Remove photo ${i + 1}`} className="ml-auto rounded-lg p-2 text-bad hover:bg-[#FDE3E1]"
                    onClick={() => set('photos', f.photos.filter((_, j) => j !== i))}><Trash2 size={15} aria-hidden /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Basic info">
          <div className="grid gap-4 px-[18px] pb-5">
            <Field label="Hotel name" error={show('name')}><input className={input} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Property type">
                <select className={input} value={f.propertyType} onChange={(e) => set('propertyType', e.target.value)}>
                  {[...new Set([f.propertyType, ...TYPES])].filter(Boolean).map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Star rating">
                <select className={input} value={f.stars} onChange={(e) => set('stars', e.target.value)}>
                  <option value="">Not rated</option>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n} star</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description guests read">
              <textarea rows={6} className="w-full resize-y rounded-xl border border-line bg-white p-3 text-sm font-medium" value={f.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
          </div>
        </Card>

        {listing ? (
          <Card title="Contact for guests & bookings">
            <div className="grid gap-4 px-[18px] pb-5">
              <Field label="Email ID" hint="Booking emails for this hotel go here." error={show('email')}><input type="email" className={input} value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
              <Field label="Mobile number" error={show('phone')}><input inputMode="numeric" className={input} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
              <h3 className="m-0 mt-2 text-base font-extrabold">Tax details</h3>
              <Field label="Legal / business name"><input className={input} value={f.legalName} onChange={(e) => set('legalName', e.target.value)} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="GSTIN" error={show('gstin')}><input className={`${input} uppercase`} value={f.gstin} onChange={(e) => set('gstin', e.target.value)} /></Field>
                <Field label="PAN" error={show('pan')}><input className={`${input} uppercase`} value={f.pan} onChange={(e) => set('pan', e.target.value)} /></Field>
              </div>
            </div>
          </Card>
        ) : (
          <Card title="Contact & tax details"><Empty>This hotel was added without an InnDesk listing, so it has no contact or tax details to edit.</Empty></Card>
        )}

        <Card title="Location">
          <div className="grid gap-4 px-[18px] pb-5">
            <Field label={listing ? 'Street address' : 'Full address'} error={show('address')}><input className={input} value={f.address} onChange={(e) => set('address', e.target.value)} /></Field>
            <Field label="Area / landmark"><input className={input} value={f.area} onChange={(e) => set('area', e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="City" error={show('city')}><input className={input} value={f.city} onChange={(e) => set('city', e.target.value)} /></Field>
              {listing && <Field label="Pin code" error={show('pincode')}><input inputMode="numeric" className={input} value={f.pincode} onChange={(e) => set('pincode', e.target.value)} /></Field>}
            </div>
            {listing && <Field label="State"><input className={input} value={f.state} onChange={(e) => set('state', e.target.value)} /></Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Map latitude" error={show('lat')}><input inputMode="decimal" className={input} value={f.lat} onChange={(e) => set('lat', e.target.value)} /></Field>
              <Field label="Map longitude"><input inputMode="decimal" className={input} value={f.lng} onChange={(e) => set('lng', e.target.value)} /></Field>
            </div>
            {f.lat && f.lng && (
              <a className="text-sm font-bold" href={`https://www.google.com/maps?q=${encodeURIComponent(f.lat)},${encodeURIComponent(f.lng)}`} target="_blank" rel="noreferrer">Check this pin on Google Maps</a>
            )}
          </div>
        </Card>

        <Card title="Policies">
          <div className="grid gap-4 px-[18px] pb-5">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Check-in time"><input className={input} value={f.checkIn} onChange={(e) => set('checkIn', e.target.value)} placeholder="12:00 PM" /></Field>
              <Field label="Check-out time"><input className={input} value={f.checkOut} onChange={(e) => set('checkOut', e.target.value)} placeholder="11:00 AM" /></Field>
            </div>
            <Toggle label="Guests can pay at the hotel" checked={f.payAtHotel} onChange={(v) => set('payAtHotel', v)} />
            <Toggle label="Couple friendly" checked={f.coupleFriendly} onChange={(v) => set('coupleFriendly', v)} />
          </div>
        </Card>
      </div>

      <Card title="Rooms & prices">
        {f.rooms.length === 0 ? <Empty>No room types.</Empty> : (
          <table className="t">
            <thead><tr><th scope="col" style={{ width: '34%' }}>Room type</th><th scope="col">Price / night (₹)</th><th scope="col">MRP (₹)</th><th scope="col">Rooms</th><th scope="col">Max guests</th></tr></thead>
            <tbody>
              {f.rooms.map((r, i) => (
                <tr key={r.key}>
                  <td>
                    <input aria-label={`Room ${i + 1} name`} className={input} value={r.name} onChange={(e) => setRoom(i, 'name', e.target.value)} />
                    {show(`room${i}`) && <span className="mt-1 block text-xs font-semibold text-bad">{show(`room${i}`)}</span>}
                  </td>
                  <td><input aria-label={`${r.name} price`} inputMode="numeric" className={input} value={r.price} onChange={(e) => setRoom(i, 'price', e.target.value)} /></td>
                  <td><input aria-label={`${r.name} MRP`} inputMode="numeric" className={input} value={r.mrp} placeholder="Same as price" onChange={(e) => setRoom(i, 'mrp', e.target.value)} /></td>
                  <td><input aria-label={`${r.name} number of rooms`} inputMode="numeric" className={input} value={r.count} onChange={(e) => setRoom(i, 'count', e.target.value)} /></td>
                  <td><input aria-label={`${r.name} max guests`} inputMode="numeric" className={input} value={r.maxGuests} onChange={(e) => setRoom(i, 'maxGuests', e.target.value)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3 pb-6">
        <span className="text-sm font-semibold text-muted">{what.length ? `Changed: ${what.join(', ')}` : 'No changes yet'}</span>
        <button type="button" className="gb h-12 px-6 text-[15px] text-navy" onClick={() => nav(`/approvals/${slug}`)}>Cancel</button>
        {saveBtn}
      </div>
    </>
  )
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">
      {label}
      {children}
      {hint && !error && <span className="text-xs font-medium">{hint}</span>}
      {error && <span className="text-xs font-semibold text-bad">{error}</span>}
    </label>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3 text-sm font-semibold">
      {label}
      <input type="checkbox" className="h-5 w-5 accent-[#E4572E]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
