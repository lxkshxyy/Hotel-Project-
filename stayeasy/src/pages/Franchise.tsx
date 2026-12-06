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
import { site } from '../config/site'
import { supabase } from '../lib/supabase'

/*
 * TRP Hotels franchisee landing page (/franchise).
 * Layout follows the reference partner page Bro sent (hero + callback form, 6-card grid,
 * owner stories, "Let's talk" banner). All copy, art and colours here are our own.
 */

const BLUE = '#2F6FED'
const GREEN = '#0E9F4F'
const YELLOW = '#FFD60A'

const perks: { icon: ReactNode; title: string; text: string }[] = [
  { icon: <HandCoins />, title: 'More bookings, more income', text: 'Fill empty rooms with guests from trphotels.com and our travel-agent network.' },
  { icon: <ShieldCheck />, title: 'A brand guests trust', text: 'Your hotel carries the TRP Hotels name and the same room standard guests expect in every city.' },
  { icon: <Globe />, title: 'Easy hotel software', text: 'Manage rooms, rates, availability and bookings from one simple owner panel.' },
  { icon: <Settings2 />, title: 'Smoother operations', text: 'Simple checklists for clean rooms and quick check-ins, so guests leave happy.' },
  { icon: <Megaphone />, title: 'Marketing that works for you', text: 'We promote your hotel online, in our offers and to corporate customers.' },
  { icon: <Users />, title: 'A team on your side', text: 'A dedicated relationship manager guides you from day one.' },
]

/*
 * Owner stories. PLACEHOLDERS until the client sends real ones (name, city, quote, photo,
 * optional video link). Remove an entry rather than inventing one.
 */
const stories: { quote: string; name: string; place: string; photo?: string; video?: string }[] = [
  { quote: '“[Hotel owner’s quote about joining TRP Hotels]”', name: '[Owner name]', place: '[City], India' },
  { quote: '“[Second owner’s quote about their results]”', name: '[Owner name]', place: '[City], India' },
]

type Form = { name: string; phone: string; hotel: string; city: string }
const empty: Form = { name: '', phone: '', hotel: '', city: '' }

export default function Franchise() {
  const formRef = useRef<HTMLDivElement>(null)
  const [form, setForm] = useState<Form>(empty)
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')

  useEffect(() => {
    document.title = `Become a TRP Hotels franchisee | ${site.name}`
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
    if (!supabase) {
      setState('done')
      return
    }
    const { error } = await supabase.from('franchise_leads').insert({
      name: form.name.trim(),
      phone: `+91${form.phone}`,
      hotel_name: form.hotel.trim(),
      city: form.city.trim(),
    })
    setState(error ? 'failed' : 'done')
  }

  const fields: { k: keyof Form; label: string; type?: string; auto?: string }[] = [
    { k: 'name', label: 'Your name', auto: 'name' },
    { k: 'phone', label: 'Phone number', type: 'tel', auto: 'tel-national' },
    { k: 'hotel', label: 'Hotel name', auto: 'organization' },
    { k: 'city', label: 'City name', auto: 'address-level2' },
  ]

  return (
    <div className="bg-[#F8FAFC] text-[#0F172A]" style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}>
      {/* Hero */}
      <section className="relative overflow-hidden" style={{ background: 'linear-gradient(180deg,#FFFFFF 0%,#D7E7F8 22%,#9DC3EC 62%,#7FB1E6 100%)' }}>
        <Clouds />
        <div className="relative mx-auto max-w-[1216px] px-4 pt-14 text-center sm:pt-16">
          <h1 className="mx-auto max-w-[620px] text-[30px] leading-[1.3] font-medium tracking-[-0.01em] sm:text-[40px]">
            Build a profitable hotel business with <span style={{ color: BLUE }}>TRP Hotels</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[520px] text-[15px] leading-6 text-[#1E293B] sm:text-base">
            Grow revenue, reduce hassle, and give your guests stays they come back for. Join the TRP Hotels family of hotel owners.
          </p>
        </div>
        <div className="relative mx-auto h-[250px] max-w-[1216px] sm:h-[330px]">
          <Buildings />
          <Pill className="top-0 right-[6%] sm:top-2 sm:right-[25%]" icon={<BedDouble className="h-5 w-5" />} title="More bookings" sub="From our site and travel agents" />
          <Pill className="top-[70px] left-[6%] sm:top-[78px] sm:left-auto sm:right-[36%]" icon={<IndianRupee className="h-5 w-5" />} title="Higher earnings" sub="Smart pricing every season" />
        </div>
        <div className="h-[110px] bg-[#E8F0FB] sm:h-[86px]" />
      </section>

      {/* Callback form */}
      <div className="relative z-10 -mt-[110px] bg-[#E8F0FB] sm:-mt-[86px]">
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
              <h2 className="text-xl font-medium">Tell us about your property</h2>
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
                        className={`h-12 w-full rounded-md border bg-white px-3.5 text-[15px] font-normal outline-none focus:border-[#2F6FED] ${f.k === 'phone' ? 'pl-12' : ''} ${errors[f.k] ? 'border-red-500' : 'border-[#CBD5E1]'}`}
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
                  className="inline-flex h-[50px] items-center gap-3 rounded-md px-9 text-base font-semibold text-[#0F172A] transition hover:brightness-95 disabled:opacity-70"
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

      {/* Why partner */}
      <section className="bg-[#E8F0FB] pt-[60px] pb-20">
        <div className="mx-auto max-w-[1216px] px-4">
          <h2 className="text-[28px] leading-tight font-semibold tracking-[-0.01em] sm:text-[32px]">
            Your trusted partner in
            <span className="mt-1 block text-[38px] leading-tight font-normal sm:text-[44px]" style={{ color: BLUE, fontFamily: "'Caveat', cursive" }}>
              business growth.
            </span>
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {perks.map((p) => (
              <div key={p.title} className="rounded-2xl bg-white p-6 shadow-[0_6px_20px_rgba(15,23,42,0.06)]">
                <span className="block h-8 w-8 [&>svg]:h-8 [&>svg]:w-8" style={{ color: GREEN }} aria-hidden="true">
                  {p.icon}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{p.title}</h3>
                <p className="mt-2 text-base leading-6 text-[#475569]">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Owner stories + Let's talk */}
      <section className="pt-10 pb-20">
        <div className="mx-auto max-w-[1216px] px-4">
          {stories.length > 0 && (
            <>
              <h2 className="text-center text-[28px] font-semibold tracking-[-0.01em] sm:text-[32px]">Real stories. Real growth.</h2>
              <div className="mt-12 grid gap-8 md:grid-cols-2">
                {stories.map((s, i) => (
                  <Story key={i} {...s} />
                ))}
              </div>
            </>
          )}

          <div className="relative mt-[120px] rounded-xl px-8 py-10 text-white sm:px-16" style={{ background: 'linear-gradient(180deg,#1A4A9E 0%,#2266C9 100%)' }}>
            <div className="max-w-[420px]">
              <h2 className="text-[28px] font-semibold sm:text-[32px]">
                Feeling unsure? <span style={{ color: YELLOW }}>Let’s talk.</span>
              </h2>
              <p className="mt-5 text-lg leading-[1.45] text-[#DCE7F8]">Our team will walk you through how the partnership works — no strings attached.</p>
              <button type="button" onClick={toForm} className="mt-8 inline-flex h-[58px] items-center gap-4 rounded-md bg-white px-7 text-lg font-medium text-[#0F172A] hover:bg-[#F1F5F9]">
                Request a callback <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>
              {site.supportPhone && (
                <p className="mt-4 text-sm text-[#DCE7F8]">
                  Or call{' '}
                  <a className="font-semibold text-white" href={`tel:${site.supportPhone.replace(/\s/g, '')}`}>
                    {site.supportPhone}
                  </a>
                </p>
              )}
            </div>
            <TalkArt />
          </div>
        </div>
      </section>
    </div>
  )
}

function Pill({ className, icon, title, sub }: { className: string; icon: ReactNode; title: string; sub: string }) {
  return (
    <div className={`absolute z-10 flex items-center gap-3 rounded-full bg-[#0B1120] py-2 pr-6 pl-2 text-left text-white shadow-lg ${className}`}>
      <span className="grid h-11 w-11 place-items-center rounded-full text-white" style={{ background: GREEN }} aria-hidden="true">
        {icon}
      </span>
      <span>
        <strong className="block text-base font-medium">{title}</strong>
        <span className="block text-xs text-[#CBD5E1]">{sub}</span>
      </span>
    </div>
  )
}

function Story({ quote, name, place, photo, video }: (typeof stories)[number]) {
  const body = (
    <div
      className="relative flex aspect-[16/9] flex-col justify-start overflow-hidden rounded-xl p-8 text-white"
      style={{ background: photo ? `linear-gradient(90deg,rgba(11,17,32,.85),rgba(11,17,32,.2)),url(${photo}) center/cover` : 'linear-gradient(135deg,#1B2B4D 0%,#3A4A6B 100%)' }}
    >
      <p className="max-w-[330px] text-[22px] leading-[1.3] font-medium sm:text-[28px]">{quote}</p>
      <p className="mt-6 text-base font-semibold">{name}</p>
      <p className="text-sm text-[#CBD5E1]">{place}</p>
      {video && (
        <span className="absolute top-1/2 left-1/2 grid h-10 w-[60px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xl bg-[#FF0000]" aria-hidden="true">
          <Play className="h-5 w-5 fill-white text-white" />
        </span>
      )}
    </div>
  )
  return video ? (
    <a href={video} target="_blank" rel="noreferrer" className="no-underline" aria-label={`Watch ${name}'s story`}>
      {body}
    </a>
  ) : (
    body
  )
}

/* Our own art: a plain building, an arrow, then the same building with the TRPOTELS sign. */
function Buildings() {
  const floors = [0, 1, 2, 3, 4]
  const tower = (x: number, sign: boolean) => (
    <g transform={`translate(${x} 95) scale(0.85)`}>
      <rect x="0" y="60" width="230" height="300" fill="#F4F6FA" />
      <rect x="150" y="90" width="110" height="270" fill="#E3E8F0" />
      {floors.map((f) => (
        <g key={f}>
          <rect x="-12" y={110 + f * 52} width="254" height="7" fill="#1A2C5B" />
          <rect x="20" y={78 + f * 52} width="40" height="30" fill="#3E6E8F" opacity=".75" />
          <rect x="180" y={100 + f * 52} width="60" height="5" fill="#1A2C5B" />
        </g>
      ))}
      {sign && (
        <g transform="translate(95 70) rotate(-12)">
          <rect width="150" height="58" rx="2" fill="#14306B" />
          <rect x="4" y="4" width="142" height="50" fill="none" stroke="#C9A14A" strokeWidth="1.5" />
          <text x="75" y="37" textAnchor="middle" fill="#E6C77A" fontFamily="Lato, sans-serif" fontSize="21" fontWeight="700" letterSpacing="3">
            TRPOTELS
          </text>
        </g>
      )}
    </g>
  )
  return (
    <svg viewBox="0 0 1216 330" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      {tower(300, false)}
      <path d="M530 275 C 570 230, 555 195, 540 235 C 530 270, 600 280, 670 250" fill="none" stroke="#1A3F8F" strokeWidth="3" strokeLinecap="round" />
      <path d="M655 240 L 673 249 L 658 263" fill="none" stroke="#1A3F8F" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {tower(700, true)}
    </svg>
  )
}

function Clouds() {
  return (
    <svg className="pointer-events-none absolute inset-x-0 bottom-[86px] h-40 w-full" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true">
      <g fill="#fff" opacity=".85">
        <ellipse cx="1130" cy="140" rx="110" ry="50" />
        <ellipse cx="1060" cy="150" rx="70" ry="30" />
        <ellipse cx="60" cy="150" rx="90" ry="30" opacity=".6" />
      </g>
    </svg>
  )
}

function TalkArt() {
  return (
    <div className="pointer-events-none absolute right-10 bottom-0 hidden h-[calc(100%+70px)] items-end md:flex lg:right-28" aria-hidden="true">
      <div className="relative grid h-[220px] w-[220px] place-items-center rounded-full bg-white/10 ring-1 ring-white/20">
        <div className="grid h-[150px] w-[150px] place-items-center rounded-full bg-white shadow-xl">
          <Headset className="h-16 w-16" style={{ color: '#1A4A9E' }} />
        </div>
        <span className="absolute top-6 right-2 rounded-full px-3 py-1 text-sm font-semibold text-[#0F172A]" style={{ background: YELLOW }}>
          We call you back
        </span>
      </div>
    </div>
  )
}
