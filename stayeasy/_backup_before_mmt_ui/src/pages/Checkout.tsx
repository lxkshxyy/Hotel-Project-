import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Check, Lock } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import HotelArt from '../components/HotelArt'
import { Logo } from '../components/Layout'
import { Spinner } from '../components/ui'
import { site } from '../config/site'
import { useAuth } from '../context/AuthContext'
import type { Hotel } from '../data/types'
import { createBooking, getHotel, getPoints } from '../lib/api'
import { addDays, bookingId, inr, nightsBetween, plural, shortDate } from '../lib/format'
import { checkCoupon, priceBreakdown } from '../lib/pricing'
import { readSearch, searchToQuery } from '../lib/search'

interface Form {
  name: string
  phone: string
  email: string
  arrival: string
  requests: string
  gst: boolean
  gstCompany: string
  gstin: string
}

const FORM_KEY = 'stayeasy.checkout.form'
const blank: Form = { name: '', phone: '', email: '', arrival: '12:00 PM – 2:00 PM', requests: '', gst: false, gstCompany: '', gstin: '' }

function loadForm(): Form {
  try {
    return { ...blank, ...JSON.parse(sessionStorage.getItem(FORM_KEY) || '{}') }
  } catch {
    return blank
  }
}

function Steps() {
  return (
    <ol aria-label="Booking steps" className="hidden items-center gap-2 text-sm font-semibold sm:flex">
      <li className="flex items-center gap-2 text-leaf-700">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-leaf-700 text-white">
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
        </span>
        Room
      </li>
      <li aria-hidden="true" className="h-0.5 w-7 bg-leaf-700" />
      <li aria-current="step" className="flex items-center gap-2 text-navy-800">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-800 text-[13px] text-white">2</span>
        Details &amp; payment
      </li>
      <li aria-hidden="true" className="h-0.5 w-7 bg-line-strong" />
      <li className="flex items-center gap-2 text-ink-500">
        <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-line-strong text-[13px]">3</span>
        Confirmed
      </li>
    </ol>
  )
}

export default function Checkout() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading: authLoading } = useAuth()
  const search = readSearch(params)
  const nights = nightsBetween(search.checkIn, search.checkOut)

  const [hotel, setHotel] = useState<Hotel | null | undefined>(undefined)
  const [form, setForm] = useState<Form>(loadForm)
  const [touched, setTouched] = useState(false)
  const [couponInput, setCouponInput] = useState('FIRSTSTAY')
  const [coupon, setCoupon] = useState<string | null>(null)
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [points, setPoints] = useState(0)
  const [usePoints, setUsePoints] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getHotel(params.get('hotel') || '').then(setHotel)
  }, [params])

  useEffect(() => {
    if (user) {
      getPoints(user.id).then(setPoints)
      setForm((f) => ({ ...f, email: f.email || user.email, name: f.name || user.name || '' }))
    }
  }, [user])

  useEffect(() => {
    try {
      sessionStorage.setItem(FORM_KEY, JSON.stringify(form))
    } catch {
      /* ignore */
    }
  }, [form])

  const room = hotel?.rooms.find((r) => r.id === params.get('room')) ?? hotel?.rooms[0]

  const price = useMemo(
    () =>
      room
        ? priceBreakdown({ room, nights, rooms: search.rooms, coupon, payNow: false, pointsToUse: usePoints ? points : 0, isMember: !!user })
        : null,
    [room, nights, search.rooms, coupon, usePoints, points, user],
  )

  if (hotel === undefined) return <Spinner label="Loading your booking" />
  if (!hotel || !room || !price)
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-extrabold text-navy-800">This booking link has expired</h1>
        <Link to="/hotels" className="btn-navy mt-6">
          Search hotels
        </Link>
      </div>
    )

  const errors = {
    name: form.name.trim().length < 2 ? 'Enter the guest’s full name.' : '',
    phone: /^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, '')) ? '' : 'Enter a valid 10-digit mobile number.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? '' : 'Enter a valid email address.',
    gstin: form.gst && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(form.gstin.trim()) ? 'Enter a valid 15-character GSTIN.' : '',
  }
  const valid = !Object.values(errors).some(Boolean)
  const loginLink = `/login?next=${encodeURIComponent(location.pathname + location.search)}`

  const applyCoupon = () => {
    if (coupon) {
      setCoupon(null)
      setCouponMsg(null)
      return
    }
    const r = checkCoupon(couponInput, nights)
    setCouponMsg({ ok: r.ok, text: r.message })
    if (r.ok) setCoupon(couponInput.trim().toUpperCase())
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    setError('')
    if (!valid) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    if (!user) {
      navigate(loginLink)
      return
    }
    setSubmitting(true)
    try {
      const requests = [form.requests.trim(), form.gst ? `GST invoice: ${form.gstCompany.trim()} (${form.gstin.trim().toUpperCase()})` : '', `Arrival: ${form.arrival}`]
        .filter(Boolean)
        .join('\n')
      const b = await createBooking(
        {
          id: bookingId(),
          hotel_slug: hotel.slug,
          hotel_name: hotel.name,
          hotel_city: `${hotel.area}, ${hotel.city}`,
          room_name: room.name,
          check_in: search.checkIn,
          check_out: search.checkOut,
          nights,
          rooms: search.rooms,
          guests: search.adults + search.children,
          guest_name: form.name.trim(),
          guest_phone: '+91' + form.phone.replace(/\D/g, ''),
          guest_email: form.email.trim(),
          special_requests: requests,
          pay_mode: 'hotel',
          coupon,
          points_used: price.points,
          room_total: price.roomTotal,
          discount_total: price.discountTotal,
          tax: price.tax,
          amount: price.total,
        },
        user.id,
      )
      sessionStorage.removeItem(FORM_KEY)
      navigate(`/bookings/${b.id}`, { state: { booking: b, justBooked: true }, replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const field = (key: keyof typeof errors) => ({
    'aria-invalid': touched && !!errors[key],
    'aria-describedby': touched && errors[key] ? `${key}-err` : undefined,
  })
  const errText = (key: keyof typeof errors) =>
    touched && errors[key] ? (
      <span id={`${key}-err`} className="text-xs font-semibold text-ember-600">
        {errors[key]}
      </span>
    ) : null

  return (
    <div className="pb-28 lg:pb-12">
      <header className="border-b border-line bg-white">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Logo />
          <Steps />
          <span className="flex items-center gap-1.5 text-[13px] text-ink-500">
            <Lock className="h-4 w-4 text-leaf-700" aria-hidden="true" /> Secure checkout
          </span>
        </div>
      </header>

      <form onSubmit={submit} noValidate className="container-page pt-6">
        <Link to={`/hotel/${hotel.slug}?${searchToQuery(search, { room: room.id })}`} className="inline-flex items-center gap-1 text-sm font-bold no-underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to hotel
        </Link>
        <h1 className="mt-2 mb-5 text-[28px] font-extrabold tracking-tight text-navy-800 sm:text-[30px]">Review and book</h1>

        <div className="flex flex-col gap-7 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-5">
            {!authLoading && !user && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-50 px-4 py-3.5">
                <span className="text-sm">
                  <strong>Sign in to book</strong> — earn Club points and get 5% member savings on this stay.
                </span>
                <Link to={loginLink} className="btn-navy min-h-10 text-sm">
                  Sign in with email code
                </Link>
              </div>
            )}

            <section className="card p-5 sm:p-6">
              <h2 className="mb-4 text-xl font-bold text-navy-800">1. Guest details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="label">
                  Full name (as on ID)
                  <input className="field" autoComplete="name" placeholder="e.g. Rahul Sharma" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} {...field('name')} />
                  {errText('name')}
                </label>
                <label className="label">
                  Mobile number
                  <span className="flex overflow-hidden rounded-xl border border-line-strong focus-within:border-navy-800">
                    <span className="bg-mist px-3 py-3 text-[15px] text-ink-900">+91</span>
                    <input
                      className="min-w-0 flex-1 px-3 py-3 text-[15px] outline-none"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={11}
                      placeholder="10-digit number"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d ]/g, '') })}
                      {...field('phone')}
                    />
                  </span>
                  {errText('phone')}
                </label>
                <label className="label">
                  Email
                  <input className="field" type="email" autoComplete="email" placeholder="for your booking voucher" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} {...field('email')} />
                  {errText('email')}
                </label>
                <label className="label">
                  Estimated arrival
                  <select className="field" value={form.arrival} onChange={(e) => setForm({ ...form, arrival: e.target.value })}>
                    {['Before 12:00 PM (early check-in request)', '12:00 PM – 2:00 PM', '2:00 PM – 6:00 PM', '6:00 PM – 10:00 PM', 'After 10:00 PM'].map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="mt-4 flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
                <input type="checkbox" checked={form.gst} onChange={(e) => setForm({ ...form, gst: e.target.checked })} className="h-[18px] w-[18px] accent-navy-800" />
                I’m booking for work — add GST details for an invoice
              </label>
              <AnimatePresence>
                {form.gst && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="grid gap-4 pt-3 sm:grid-cols-2">
                      <label className="label">
                        Company name
                        <input className="field" value={form.gstCompany} onChange={(e) => setForm({ ...form, gstCompany: e.target.value })} />
                      </label>
                      <label className="label">
                        GSTIN
                        <input className="field uppercase" maxLength={15} value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} {...field('gstin')} />
                        {errText('gstin')}
                      </label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <label className="label mt-4">
                Special requests (optional)
                <textarea
                  className="field resize-y"
                  rows={2}
                  placeholder="Extra pillow, ground floor, late check-out…"
                  value={form.requests}
                  onChange={(e) => setForm({ ...form, requests: e.target.value })}
                />
              </label>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="mb-4 text-xl font-bold text-navy-800">2. Offers &amp; points</h2>
              <div className="flex gap-2.5">
                <label className="label flex-1">
                  Coupon code
                  <input
                    className="field font-bold tracking-wider uppercase"
                    value={coupon ?? couponInput}
                    disabled={!!coupon}
                    onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        applyCoupon()
                      }
                    }}
                  />
                </label>
                <button type="button" className="btn-navy self-end" onClick={applyCoupon}>
                  {coupon ? 'Remove' : 'Apply'}
                </button>
              </div>
              <AnimatePresence>
                {couponMsg && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="status"
                    className={`mt-2.5 text-sm font-semibold ${couponMsg.ok ? 'text-leaf-700' : 'text-ember-600'}`}
                  >
                    {couponMsg.ok ? '✓ ' : ''}
                    {couponMsg.text}
                  </motion.p>
                )}
              </AnimatePresence>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {[
                  { code: 'FIRSTSTAY', d: `Flat ${inr(site.firstStayDiscount)} off your first booking` },
                  { code: 'LONGSTAY', d: '10% off on stays of 5+ nights' },
                ].map((c) => (
                  <button
                    type="button"
                    key={c.code}
                    disabled={!!coupon}
                    onClick={() => {
                      setCouponInput(c.code)
                      const r = checkCoupon(c.code, nights)
                      setCouponMsg({ ok: r.ok, text: r.message })
                      if (r.ok) setCoupon(c.code)
                    }}
                    className="rounded-xl border border-dashed border-line-strong p-3 text-left hover:bg-canvas disabled:opacity-60"
                  >
                    <strong className="font-mono tracking-wider text-ember-600">{c.code}</strong>
                    <span className="block text-[13px] text-ink-700">{c.d}</span>
                  </button>
                ))}
              </div>
              {user ? (
                <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-leaf-50 px-4 py-3">
                  <span className="text-sm">
                    <strong className="text-leaf-800">Use {points} Club points</strong>
                    <br />
                    <span className="text-ink-700">1 point = ₹1 · you have {points} points</span>
                  </span>
                  <input type="checkbox" disabled={points <= 0} checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} className="h-[22px] w-[22px] accent-leaf-700" />
                </label>
              ) : (
                <p className="mt-4 rounded-xl bg-leaf-50 px-4 py-3 text-sm text-leaf-800">Sign in to use Club points and member savings.</p>
              )}
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="mb-4 text-xl font-bold text-navy-800">3. How would you like to pay?</h2>
              <div role="radiogroup" aria-label="Payment option" className="flex flex-col gap-3">
                <div role="radio" aria-checked="true" className="flex items-start gap-3.5 rounded-2xl border-2 border-navy-800 bg-[#F6F8FD] p-4">
                  <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-navy-800">
                    <span className="h-2.5 w-2.5 rounded-full bg-navy-800" />
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <strong>Pay at hotel</strong>
                      <span className="rounded-full bg-navy-100 px-2 py-0.5 text-xs font-bold text-navy-800">No prepayment</span>
                    </span>
                    <span className="text-sm text-ink-700">Reserve with no payment now. Pay by cash, card or UPI at check-in.</span>
                  </span>
                </div>
                <div role="radio" aria-checked="false" aria-disabled="true" className="flex items-start gap-3.5 rounded-2xl border-2 border-line p-4 opacity-70">
                  <span className="mt-0.5 h-[22px] w-[22px] shrink-0 rounded-full border-2 border-line-strong" />
                  <span className="flex flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <strong>Pay now</strong>
                      <span className="rounded-full bg-mist px-2 py-0.5 text-xs font-bold text-ink-500">Coming soon</span>
                    </span>
                    <span className="text-sm text-ink-700">UPI, cards, net banking or wallets with an extra 5% off.</span>
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside aria-label="Booking summary" className="flex flex-col gap-4 lg:sticky lg:top-6 lg:w-[380px] lg:shrink-0">
            <div className="card flex flex-col gap-4 p-5 shadow-card">
              <div className="flex gap-3">
                <div className="h-[72px] w-[88px] shrink-0 overflow-hidden rounded-xl">
                  <HotelArt hue={hotel.hue} photo={hotel.photos?.[0]} />
                </div>
                <div>
                  <strong className="block leading-snug">{hotel.name}</strong>
                  <span className="text-[13px] text-ink-500">
                    {hotel.area}, {hotel.city} · {hotel.rating} ★
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-canvas p-3 text-[13px]">
                <div>
                  <span className="text-ink-500">Check-in</span>
                  <br />
                  <strong>{shortDate(search.checkIn)}</strong>
                  <br />
                  {site.checkInTime}
                </div>
                <div>
                  <span className="text-ink-500">Check-out</span>
                  <br />
                  <strong>{shortDate(search.checkOut)}</strong>
                  <br />
                  {site.checkOutTime}
                </div>
                <div className="col-span-2">
                  <span className="text-ink-500">Room</span>
                  <br />
                  <strong>
                    {room.name} · {plural(nights, 'night')} · {plural(search.rooms, 'room')} · {plural(search.adults + search.children, 'guest')}
                  </strong>
                </div>
              </div>
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <dt>Room price</dt>
                  <dd>{inr(price.mrpTotal)}</dd>
                </div>
                <div className="flex justify-between text-leaf-700">
                  <dt>Instant discount</dt>
                  <dd>– {inr(price.instant)}</dd>
                </div>
                {price.member > 0 && (
                  <div className="flex justify-between text-leaf-700">
                    <dt>Member saving (5%)</dt>
                    <dd>– {inr(price.member)}</dd>
                  </div>
                )}
                {price.couponOff > 0 && (
                  <div className="flex justify-between text-leaf-700">
                    <dt>Coupon {coupon}</dt>
                    <dd>– {inr(price.couponOff)}</dd>
                  </div>
                )}
                {price.points > 0 && (
                  <div className="flex justify-between text-leaf-700">
                    <dt>Club points</dt>
                    <dd>– {inr(price.points)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt>Taxes ({Math.round(price.taxRate * 100)}% GST)</dt>
                  <dd>{inr(price.tax)}</dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2.5 text-lg font-extrabold">
                  <dt>Total to pay at hotel</dt>
                  <dd>{inr(price.total)}</dd>
                </div>
                <p className="text-right text-[13px] font-bold text-leaf-700">You save {inr(price.saved)} on this booking</p>
              </dl>
              {error && (
                <p role="alert" className="rounded-lg bg-ember-50 px-3 py-2 text-sm font-semibold text-ember-700">
                  {error}
                </p>
              )}
              <button type="submit" className="btn-primary hidden min-h-[52px] text-[17px] lg:inline-flex" disabled={submitting}>
                {submitting ? 'Booking…' : user ? 'Book now, pay at hotel' : 'Sign in & book'}
              </button>
              <span className="text-center text-xs text-ink-500">By booking you agree to the hotel policies and cancellation terms.</span>
            </div>
            <div className="card flex flex-col gap-2 p-4 text-sm">
              <strong>Cancellation policy</strong>
              <span className="font-semibold text-leaf-700">
                Free cancellation till {shortDate(addDays(search.checkIn, -1))}, {site.checkInTime}
              </span>
              <span className="text-ink-700">After that, the first night’s charge applies. No-shows are charged in full.</span>
            </div>
          </aside>
        </div>

        {/* Mobile submit bar */}
        <div
          className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white px-4 pt-3 lg:hidden"
          style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
        >
          <div className="flex-1">
            <strong className="block text-xl">{inr(price.total)}</strong>
            <span className="text-xs text-ink-500">pay at hotel · incl. taxes</span>
          </div>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Booking…' : user ? 'Book now' : 'Sign in & book'}
          </button>
        </div>
      </form>
    </div>
  )
}
