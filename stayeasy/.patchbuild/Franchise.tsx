import {
  ArrowRight,
  BedDouble,
  CheckCircle2,
  Globe,
  HandCoins,
  Headset,
  IndianRupee,
  Megaphone,
  Play,
  Settings2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { n as site } from './site-B7rrNg6P.js'
// @ts-ignore
import './f.css'

/*
 * TRPOTELS franchisee landing page (/franchise).
 * Layout follows the reference partner page Bro sent (hero + callback form, 6-card grid,
 * owner stories, "Let's talk" banner). All copy, art and colours here are our own.
 */

const SB_URL = 'https://hqnjpkghwptxivkqseru.supabase.co'
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhxbmpwa2dod3B0eGl2a3FzZXJ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM4NzQ5NzQsImV4cCI6MjEwOTQ1MDk3NH0.d4lhzcYxnD_HCpdryEoMNfrnFHQcnCxxluQC7onGroU'
const BLUE = '#C2410C' // site ember (was blue)
const GREEN = '#C2410C' // site ember (was green)
const YELLOW = '#C2410C' // site ember button (was yellow)

const perks: { icon: ReactNode; title: string; text: string }[] = [
  { icon: <HandCoins />, title: 'More bookings, more income', text: 'Fill empty rooms with guests from trphotels.com and our travel-agent network.' },
  { icon: <ShieldCheck />, title: 'A brand guests trust', text: 'Your hotel carries the TRPOTELS name and the same room standard guests expect in every city.' },
  { icon: <Globe />, title: 'Easy hotel software', text: 'Manage rooms, rates, availability and bookings from one simple owner panel.' },
  { icon: <Settings2 />, title: 'Smoother operations', text: 'Simple checklists for clean rooms and quick check-ins, so guests leave happy.' },
  { icon: <Megaphone />, title: 'Marketing that works for you', text: 'We promote your hotel online, in our offers and to corporate customers.' },
  { icon: <Users />, title: 'A team on your side', text: 'A dedicated relationship manager guides you from day one.' },
]

/*
 * Owner stories. PLACEHOLDERS until the client sends real ones (name, city, quote, photo,
 * optional video link). Remove an entry rather than inventing one.
 */
const stories: { quote: string; name: string; role: string; place: string; photo?: string; video?: string; sample?: boolean }[] = [
  {
    quote: 'We always had clean rooms, but weekdays stayed empty. After joining TRPOTELS, guests find us online and trust the brand before they even arrive.',
    name: 'Rakesh Agrawal',
    role: 'Owner, Hotel Shree Residency',
    place: 'Indore, Madhya Pradesh',
    sample: true,
  },
  {
    quote: 'The TRPOTELS team set up our photos, prices and listings in one week. Festival season is now fully booked and our regular guests keep coming back.',
    name: 'Sunita Sharma',
    role: 'Owner, Mahakal Stay Inn',
    place: 'Ujjain, Madhya Pradesh',
    sample: true,
  },
]

// Sample stories are for review only: hide them on the live domain until real owners (with consent) replace them.
const liveHost = typeof location !== 'undefined' && /(^|\.)trphotels\.com$/.test(location.hostname) && !/^testtr\./.test(location.hostname)
const shownStories = stories.filter((st) => !(st.sample && liveHost))

type Form = { name: string; phone: string; hotel: string; city: string }
const empty: Form = { name: '', phone: '', hotel: '', city: '' }

export default function Franchise() {
  const formRef = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState<Form>(empty)
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')

  useEffect(() => {
    document.title = `Become a TRPOTELS franchisee | ${site.name}`
  }, [])

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = k === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const toForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => formRef.current?.querySelector('input')?.focus({ preventScroll: true }), 500)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const er: typeof errors = {}
    if (form.name.trim().length < 2) er.name = 'Enter your name'
    if (!/^[6-9]\d{9}$/.test(form.phone)) er.phone = 'Enter a 10-digit mobile number'
    if (form.hotel.trim().length < 2) er.hotel = 'Enter your hotel name'
    if (form.city.trim().length < 2) er.city = 'Enter your city'
    setErrors(er)
    if (Object.keys(er).length) return
    setState('sending')
    let ok = false
    try {
      const r = await fetch(`${SB_URL}/rest/v1/franchise_leads`, {
        method: 'POST',
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ name: form.name.trim(), phone: `+91${form.phone}`, hotel_name: form.hotel.trim(), city: form.city.trim() }),
      })
      ok = r.ok
    } catch {
      ok = false
    }
    const error = !ok
    setState(error ? 'failed' : 'done')
  }

  const fields: { k: keyof Form; label: string; type?: string; auto?: string }[] = [
    { k: 'name', label: 'Your name', auto: 'name' },
    { k: 'phone', label: 'Phone number', type: 'tel', auto: 'tel-national' },
    { k: 'hotel', label: 'Hotel name', auto: 'organization' },
    { k: 'city', label: 'City name', auto: 'address-level2' },
  ]

  return (
    <div className="trp-fr bg-[#F8FAFC] text-[#0B1F4A]" style={{ fontFamily: "Lato, ui-sans-serif, system-ui, sans-serif" }}>
      {/* Hero: Bro's growth photo as background; text on the photo; form centred on the photo's bottom edge */}
      <section className="trp-fr-hero relative overflow-hidden">
        <div className="relative mx-auto max-w-[1216px] px-4 pt-14 text-center sm:pt-16">
          <h1 className="mx-auto max-w-[620px] text-[30px] leading-[1.2] font-black tracking-[-0.01em] sm:text-[46px]">
            Build a profitable hotel business with <span style={{ color: BLUE }}>TRPOTELS</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[520px] text-[15px] leading-6 text-[#1E293B] sm:text-base">
            Grow revenue, reduce hassle, and give your guests stays they come back for. Join the TRPOTELS family of hotel owners.
          </p>
        </div>
        <div className="relative mx-auto h-[190px] max-w-[1216px] sm:h-[250px]">
          <Pill className="top-3 left-4 sm:top-6 sm:left-[2%]" icon={<BedDouble className="h-5 w-5" />} title="More bookings" sub="From our site and travel agents" />
          <Pill className="top-[84px] left-4 sm:top-[100px] sm:left-[9%]" icon={<IndianRupee className="h-5 w-5" />} title="Higher earnings" sub="Smart pricing every season" />
        </div>

      {/* Callback form: the photo ends exactly at the middle of this card */}
      <div className="trp-fr-formband relative z-10">
      <div ref={formRef} id="callback" className="mx-auto max-w-[1216px] scroll-mt-28 px-4">
        <div className="rounded-xl bg-white px-6 pt-5 pb-5 shadow-[0_8px_30px_rgba(15,23,42,0.08)]">
          {state === 'done' ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <CheckCircle2 className="h-10 w-10" style={{ color: GREEN }} aria-hidden="true" />
              <p className="text-xl font-medium">Thank you, {form.name.split(' ')[0]}!</p>
              <p className="text-[15px] text-[#475569]">Our team will call you on +91 {form.phone} soon.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <h2 className="text-xl font-black">Tell us about your property</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {fields.map((f) => (
                  <label key={f.k} className="flex flex-col gap-2 text-sm font-medium text-[#1E293B]">
                    {f.label}
                    <span className="relative">
                      {f.k === 'phone' && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] text-[#64748B]">+91</span>}
                      <input
                        type={f.type ?? 'text'}
                        inputMode={f.k === 'phone' ? 'numeric' : undefined}
                        autoComplete={f.auto}
                        value={form[f.k]}
                        onChange={set(f.k)}
                        aria-invalid={!!errors[f.k]}
                        className={`h-12 w-full rounded-md border bg-white px-3.5 text-[15px] font-normal outline-none focus:border-[#14306B] focus:ring-2 focus:ring-[#14306B]/15 ${f.k === 'phone' ? 'pl-12' : ''} ${errors[f.k] ? 'border-red-500' : 'border-[#CBD5E1]'}`}
                      />
                    </span>
                    {errors[f.k] && <span className="text-xs font-normal text-red-600">{errors[f.k]}</span>}
                  </label>
                ))}
              </div>
              {state === 'failed' && (
                <p className="mt-3 text-center text-sm text-red-600">
                  Couldn’t send right now.{' '}
                  {site.supportEmail ? (
                    <a href={`mailto:${site.supportEmail}?subject=${encodeURIComponent('Franchise enquiry: ' + form.hotel)}&body=${encodeURIComponent(`Name: ${form.name}\nPhone: +91${form.phone}\nHotel: ${form.hotel}\nCity: ${form.city}`)}`}>Email us instead</a>
                  ) : (
                    'Please try again.'
                  )}
                </p>
              )}
              <div className="mt-4 flex justify-center">
                <button
                  type="submit"
                  disabled={state === 'sending'}
                  className="inline-flex h-[50px] items-center gap-3 rounded-xl px-9 text-base font-black text-white shadow-[0_10px_22px_rgba(194,65,12,.3)] transition hover:brightness-90 disabled:opacity-70"
                  style={{ background: YELLOW }}
                >
                  {state === 'sending' ? 'Sending…' : 'Request a callback'} <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      </div>
      </section>

      {/* Why partner */}
      <section className="bg-[#E8F0FB] pt-[60px] pb-20">
        <div className="mx-auto max-w-[1216px] px-4">
          <h2 className="text-[28px] leading-tight font-black tracking-[-0.01em] sm:text-[36px]">
            Your trusted partner in
            <span className="block text-[28px] leading-tight font-black sm:text-[36px]" style={{ color: BLUE }}>
              business growth.
            </span>
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {perks.map((p) => (
              <div key={p.title} className="rounded-[20px] border border-[#E2E6EF] bg-white p-6 shadow-[0_8px_24px_rgba(11,31,74,0.06)]">
                <span className="grid h-12 w-12 place-items-center rounded-[15px] bg-[#FFF1E8] shadow-[inset_0_0_0_1px_#FBD9C4] [&>svg]:h-6 [&>svg]:w-6" style={{ color: GREEN }} aria-hidden="true">
                  {p.icon}
                </span>
                <h3 className="mt-4 text-xl font-black text-[#0B1F4A]">{p.title}</h3>
                <p className="mt-2 text-base leading-6 text-[#5B6475]">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Owner stories + Let's talk */}
      <section className="pt-10 pb-20">
        <div className="mx-auto max-w-[1216px] px-4">
          {shownStories.length > 0 && (
            <>
              <div className="trp-st-head">
                <span className="trp-st-eyebrow">Owner stories</span>
                <h2 className="trp-st-title">
                  Real stories. <em>Real growth.</em>
                </h2>
              </div>
              <div className="trp-st-grid">
                {shownStories.map((s, i) => (
                  <Story key={i} {...s} />
                ))}
              </div>
            </>
          )}

          {/* "Let's talk" box in the site theme; Bro's TRPOTELS staff photo stands at the right with his head above the box */}
          <div className="trp-talk">
            <div className="trp-talk-text">
              <h2 className="trp-talk-h">
                Feeling unsure? <em>Let’s talk.</em>
              </h2>
              <p className="trp-talk-p">Our team will walk you through how the partnership works, with no strings attached.</p>
              <button type="button" onClick={toForm} className="trp-talk-btn">
                Request a callback <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
              {site.supportPhone && (
                <p className="mt-4 text-sm text-[#D3DCEE]">
                  Or call{' '}
                  <a className="font-bold text-white" href={`tel:${site.supportPhone.replace(/\s/g, '')}`}>
                    {site.supportPhone}
                  </a>
                </p>
              )}
            </div>
            <div className="trp-talk-art" aria-hidden="true">
              <img src="/franchise-img/talk-person.webp" alt="" width={520} height={764} loading="lazy" decoding="async" />
              <span className="trp-talk-tag">We call you back</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function Pill({ className, icon, title, sub }: { className: string; icon: ReactNode; title: string; sub: string }) {
  return (
    <div className={`absolute z-10 flex items-center gap-3 rounded-full bg-[#0B1F4A] py-2 pr-6 pl-2 text-left text-white shadow-lg ${className}`}>
      <span className="grid h-11 w-11 place-items-center rounded-full text-white" style={{ background: GREEN }} aria-hidden="true">
        {icon}
      </span>
      <span>
        <strong className="block text-base font-black">{title}</strong>
        <span className="block text-xs text-[#CBD5E1]">{sub}</span>
      </span>
    </div>
  )
}

function Story({ quote, name, role, place, photo, video, sample }: (typeof stories)[number]) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('')
  const isInsta = !!video && /instagram\.com/.test(video)
  return (
    <figure className="trp-st-card">
      <span className="trp-st-mark" aria-hidden="true">“</span>
      <blockquote className="trp-st-quote">{quote}</blockquote>
      <figcaption className="trp-st-foot">
        <span className="trp-st-av" aria-hidden="true">
          {photo ? <img src={photo} alt="" loading="lazy" /> : initials}
        </span>
        <span className="trp-st-who">
          <strong>{name}</strong>
          <span>{role}</span>
          <span className="trp-st-place">{place}</span>
        </span>
        {video && (
          <a className="trp-st-video" href={video} target="_blank" rel="noreferrer" aria-label={`Watch ${name}'s story on ${isInsta ? 'Instagram' : 'YouTube'}`}>
            <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Watch
          </a>
        )}
      </figcaption>
    </figure>
  )
}

/* Our own art: a plain building, an arrow, then the same building with the TRPOTELS sign. */

