import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BedDouble, Building2, CircleAlert, Gift, Images, Landmark, MapPin, Phone, ScrollText, Sparkles, Users } from 'lucide-react'
import { useAdmin } from '../context/Admin'
import { listingFor, ownerFor } from '../lib/data'
import { changedSections, draftFrom, saveHotel, sectionOf, SECTION_LABEL, validate, type Draft, type Json } from '../lib/edit'
import { Card, Empty, PageHead } from '../components/ui'
import Photos from './edit/Photos'
import Rooms from './edit/Rooms'
import Amenities from './edit/Amenities'
import { Basics, Contact, Finance, Inclusions, Location, Policies, Rules } from './edit/Info'
import type { SectionProps } from './edit/kit'

type Key = 'photos' | 'basics' | 'contact' | 'rules' | 'location' | 'policies' | 'rooms' | 'amenities' | 'inclusions' | 'finance'
const SECTIONS: { key: Key; title: string; icon: typeof Images; full?: boolean; count?: (L: Json) => number }[] = [
  { key: 'photos', title: 'Photos', icon: Images, count: (L) => L.photos.length },
  { key: 'basics', title: 'Basic info', icon: Building2 },
  { key: 'contact', title: 'Contact details', icon: Phone, full: true },
  { key: 'rules', title: 'Guest & house rules', icon: Users, full: true },
  { key: 'location', title: 'Location & how to reach', icon: MapPin },
  { key: 'policies', title: 'Policies', icon: ScrollText },
  { key: 'rooms', title: 'Rooms & prices', icon: BedDouble, count: (L) => L.rooms.length },
  { key: 'amenities', title: 'Amenities', icon: Sparkles, count: (L) => L.amenities.length },
  { key: 'inclusions', title: 'Inclusions', icon: Gift, full: true, count: (L) => L.inclusions.length },
  { key: 'finance', title: 'Tax & bank', icon: Landmark, full: true },
]

export default function EditHotel() {
  const { slug } = useParams()
  const { data } = useAdmin()
  const hotel = data!.hotels.find((h) => h.slug === slug)
  if (!hotel) return <Card><Empty>This hotel was not found. <Link to="/hotels">Back to all hotels</Link></Empty></Card>
  return <Editor key={hotel.slug + hotel.updatedAt} slug={hotel.slug} />
}

function Editor({ slug }: { slug: string }) {
  const { data, reload } = useAdmin()
  const d = data!
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const hotel = d.hotels.find((h) => h.slug === slug)!
  const listing = listingFor(hotel, d)
  const owner = ownerFor(hotel, d)
  const before = useMemo<Draft>(() => draftFrom(hotel, listing), [hotel, listing])
  const [draft, setDraft] = useState<Draft>(() => structuredClone(before))
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const { L, lite } = draft
  const list = SECTIONS.filter((s) => !lite || !s.full)
  const cur = (list.find((s) => s.key === params.get('s'))?.key ?? 'photos') as Key
  const errors = validate(draft)
  const bad = new Set(Object.keys(errors).map(sectionOf))
  const changed = changedSections(before.L, L)
  const dirty = changed.length > 0

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const edit = (fn: (l: Json) => void) => {
    setDraft((x) => { const L2 = structuredClone(x.L); fn(L2); return { ...x, L: L2 } })
    setMsg(null)
  }
  const open = (k: Key) => { setParams({ s: k }, { replace: true }); window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }

  async function save() {
    setTried(true)
    setMsg(null)
    const first = SECTIONS.find((s) => bad.has(s.key))
    if (first) {
      open(first.key)
      return setMsg({ ok: false, text: `Fix the fields marked in red in ${SECTIONS.filter((s) => bad.has(s.key)).map((s) => s.title).join(', ')}, then save again.` })
    }
    setBusy(true)
    try {
      await saveHotel(hotel, listing, before, draft)
      await reload()
      setMsg({ ok: true, text: 'Saved. trpotels.com now shows the new details.' })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not save.' })
    } finally {
      setBusy(false)
    }
  }

  const props: SectionProps = { L, lite, edit, slug, err: (k) => (tried ? errors[k] : undefined) }
  const saveBtn = (
    <button type="button" className="gp h-12 px-7 text-[15px]" disabled={busy || uploading > 0 || !dirty} onClick={() => void save()}>
      {busy ? 'Saving…' : uploading ? 'Uploading photos…' : 'Save changes'}
    </button>
  )

  return (
    <>
      <div>
        <Link to={`/approvals/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold no-underline"><ArrowLeft size={16} aria-hidden /> Back to review</Link>
      </div>
      <PageHead title={`Edit ${hotel.name}`}
        sub={<>Changes show on trpotels.com straight away{lite ? '' : ' and in the owner’s InnDesk'}.{owner?.fullName ? ` Listed by ${owner.fullName}${owner.email ? ` (${owner.email})` : ''}.` : ''}</>}
        right={saveBtn} />

      {msg && (
        <p role={msg.ok ? 'status' : 'alert'} className={`card m-0 p-4 text-sm font-semibold ${msg.ok ? 'border-[#A6E0BF] bg-[#F1FBF5] text-good' : 'border-[#F4B4AE] bg-[#FFF4F3] text-bad'}`}>{msg.text}</p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="card p-2 lg:sticky lg:top-5">
          <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 lg:flex-col">
            {list.map((s) => {
              const on = s.key === cur
              const Icon = s.icon
              const err = tried && bad.has(s.key)
              return (
                <li key={s.key} className="shrink-0">
                  <button type="button" aria-current={on ? 'page' : undefined} onClick={() => open(s.key)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold whitespace-nowrap transition ${on ? 'bg-navy text-white' : 'text-ink hover:bg-[#F1F4F8]'}`}>
                    <Icon size={17} aria-hidden className={on ? 'text-white' : 'text-muted'} />
                    <span className="flex-1">{s.title}</span>
                    {s.count && <span className={`text-xs font-bold ${on ? 'text-white/80' : 'text-muted'}`}>{s.count(L)}</span>}
                    {err ? <CircleAlert size={16} className={on ? 'text-white' : 'text-bad'} aria-label="Needs a fix" />
                      : changed.includes(s.key) && <span className={`h-2 w-2 rounded-full ${on ? 'bg-white' : 'bg-ember'}`} title="Changed, not saved yet" />}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="m-0 hidden px-3 pt-3 pb-2 text-xs font-semibold text-muted lg:block">
            {dirty ? `Not saved yet: ${changed.map((k) => SECTION_LABEL[k]).join(', ')}` : 'No changes yet'}
          </p>
        </nav>

        <div className="grid min-w-0 gap-5">
          {cur === 'photos' && <Photos {...props} onBusy={setUploading} />}
          {cur === 'basics' && <Basics {...props} />}
          {cur === 'contact' && <Contact {...props} />}
          {cur === 'rules' && <Rules {...props} />}
          {cur === 'location' && <Location {...props} />}
          {cur === 'policies' && <Policies {...props} />}
          {cur === 'rooms' && <Rooms {...props} roomErr={(i) => props.err(`rooms.${i}`)} />}
          {cur === 'amenities' && <Amenities {...props} />}
          {cur === 'inclusions' && <Inclusions {...props} />}
          {cur === 'finance' && <Finance {...props} />}
          {lite && cur === 'photos' && <p className="m-0 text-[13px] font-medium text-muted">This older hotel was added before InnDesk, so contact, guest rules, inclusions and tax details don’t exist for it.</p>}
          <div className="flex flex-wrap items-center justify-end gap-3 pb-6">
            <button type="button" className="gb h-12 px-6 text-[15px] text-navy" onClick={() => nav(`/approvals/${slug}`)}>Cancel</button>
            {saveBtn}
          </div>
        </div>
      </div>
    </>
  )
}
