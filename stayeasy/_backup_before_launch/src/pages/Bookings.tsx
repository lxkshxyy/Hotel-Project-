import { motion } from 'framer-motion'
import { BedDouble, Check, Download, MapPin, Phone, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import HotelArt from '../components/HotelArt'
import TripsShell, { TripsEmpty, type TripTab } from '../components/TripsShell'
import { Spinner } from '../components/ui'
import { site } from '../config/site'
import { useAuth } from '../context/AuthContext'
import { hotels as bundledHotels } from '../data/hotels'
import type { Booking, Hotel } from '../data/types'
import { cancelBooking, getBooking, getHotel, listBookings } from '../lib/api'
import { pointsFor } from '../lib/club'
import { addDays, inr, plural, shortDate, todayISO } from '../lib/format'

const canCancel = (b: Booking) => b.status === 'confirmed' && addDays(todayISO(), 1) <= b.check_in

/** Booking confirmation + details page: /bookings/:id */
export function BookingDetail() {
  const { id = '' } = useParams()
  const location = useLocation() as { state?: { booking?: Booking; justBooked?: boolean } }
  const { user, loading } = useAuth()
  const [booking, setBooking] = useState<Booking | null | undefined>(location.state?.booking)
  const [busy, setBusy] = useState(false)
  const [hotel, setHotel] = useState<Hotel | null>(null)
  const [pdf, setPdf] = useState<'' | 'download' | 'share'>('')
  const [pdfMsg, setPdfMsg] = useState('')
  const justBooked = location.state?.justBooked

  useEffect(() => {
    if (booking) getHotel(booking.hotel_slug).then(setHotel).catch(() => setHotel(null))
  }, [booking?.hotel_slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const makePdf = async (mode: 'download' | 'share') => {
    if (!booking || pdf) return
    setPdf(mode)
    setPdfMsg('')
    try {
      const v = await import('../lib/voucherPdf')
      if (mode === 'download') {
        await v.downloadVoucher(booking, hotel)
        setPdfMsg('Voucher PDF downloaded.')
      } else {
        const r = await v.shareVoucher(booking, hotel)
        setPdfMsg(r === 'downloaded' ? 'Sharing isn’t available in this browser, so the PDF was downloaded. You can attach it to an email or WhatsApp.' : '')
      }
    } catch {
      setPdfMsg('Could not create the PDF. Please try again.')
    } finally {
      setPdf('')
    }
  }

  useEffect(() => {
    if (!booking && user) getBooking(id).then(setBooking).catch(() => setBooking(null))
  }, [id, user]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!loading && !user) return <Navigate to={`/login?next=/bookings/${id}`} replace />
  if (booking === undefined) return <Spinner label="Loading booking" />
  if (booking === null)
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-extrabold text-navy-800">Booking not found</h1>
        <Link to="/bookings" className="btn-navy mt-6">
          My bookings
        </Link>
      </div>
    )

  const cancelled = booking.status === 'cancelled'

  return (
    <div className="container-page max-w-[880px] pt-8 pb-12">
      <div className="flex flex-col items-center gap-2.5 text-center">
        <motion.span
          initial={justBooked ? { scale: 0 } : false}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className={`flex h-[72px] w-[72px] items-center justify-center rounded-full ${cancelled ? 'bg-ink-400' : 'bg-leaf-700'}`}
        >
          <Check className="h-10 w-10 text-white" strokeWidth={3} aria-hidden="true" />
        </motion.span>
        <h1 className="text-[28px] font-extrabold tracking-tight text-navy-800 sm:text-[34px]">
          {cancelled ? 'This booking was cancelled' : justBooked ? 'Your stay is confirmed!' : 'Booking details'}
        </h1>
        <p className="text-ink-700">
          Booking ID <strong className="font-mono text-ink-900">{booking.id}</strong>
          {!cancelled && ` · Confirmation sent to ${booking.guest_email}`}
        </p>
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="flex flex-col sm:flex-row">
          <div className="aspect-[16/9] sm:aspect-auto sm:w-[260px] sm:shrink-0">
            <HotelArt hue={200} photo={hotel?.photos?.[0]} label={booking.hotel_name} />
          </div>
          <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
            <div>
              <Link to={`/hotel/${booking.hotel_slug}`} className="text-xl font-bold text-navy-800 no-underline hover:underline">
                {booking.hotel_name}
              </Link>
              <span className="flex items-center gap-1 text-sm text-ink-500">
                <MapPin className="h-4 w-4" aria-hidden="true" /> {booking.hotel_city}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-canvas p-3.5 text-sm sm:grid-cols-4">
              <div>
                <span className="text-ink-500">Check-in</span>
                <br />
                <strong>{shortDate(booking.check_in)}</strong>
                <br />
                {site.checkInTime}
              </div>
              <div>
                <span className="text-ink-500">Check-out</span>
                <br />
                <strong>{shortDate(booking.check_out)}</strong>
                <br />
                {site.checkOutTime}
              </div>
              <div>
                <span className="text-ink-500">Guests</span>
                <br />
                <strong>{plural(booking.guests, 'guest')}</strong>
                <br />
                {plural(booking.rooms, 'room')}
              </div>
              <div>
                <span className="text-ink-500">Room</span>
                <br />
                <strong>{booking.room_name}</strong>
                <br />
                {plural(booking.nights, 'night')}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span>
                {cancelled ? 'Amount' : 'Pay at hotel'}: <strong className="text-lg">{inr(booking.amount)}</strong>
                <span className="ml-1 text-xs text-ink-500">incl. {inr(booking.tax)} GST</span>
              </span>
              <span className="text-sm text-ink-500">Guest: {booking.guest_name}</span>
            </div>
            {!!booking.extras?.length && (
              <p className="text-[13px] text-ink-500">Includes add-ons: {booking.extras.map((x) => `${x.label} (${inr(x.amount)})`).join(' · ')}</p>
            )}
          </div>
        </div>
      </section>

      {!cancelled && (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <section className="card flex flex-col gap-3 p-5">
            <strong className="text-lg text-navy-800">Before you arrive</strong>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-ink-700">
              <li>Carry a government photo ID for every adult guest.</li>
              <li>Show booking ID {booking.id} at the front desk.</li>
              <li>Any issue with your room? Call us — we sort it within 30 minutes.</li>
            </ol>
            <div className="mt-1 flex flex-wrap gap-2">
              <button type="button" className="btn-navy min-h-10 text-sm" disabled={!!pdf} onClick={() => makePdf('download')}>
                <Download className="h-4 w-4" aria-hidden="true" /> {pdf === 'download' ? 'Preparing PDF…' : 'Download voucher (PDF)'}
              </button>
              <button type="button" className="btn-outline min-h-10 text-sm" disabled={!!pdf} onClick={() => makePdf('share')}>
                <Share2 className="h-4 w-4" aria-hidden="true" /> {pdf === 'share' ? 'Preparing…' : 'Share voucher'}
              </button>
              <a href={`tel:${site.supportPhone.replace(/\s/g, '')}`} className="btn-outline min-h-10 text-sm">
                <Phone className="h-4 w-4" aria-hidden="true" /> Call support
              </a>
            </div>
            {pdfMsg && (
              <p role="status" className="text-[13px] font-semibold text-leaf-700">
                {pdfMsg}
              </p>
            )}
          </section>
          <section className="flex flex-col gap-2 rounded-2xl bg-navy-900 p-5 text-white">
            <span className="text-[13px] font-bold tracking-[0.06em] text-ember-200 uppercase">{site.name} Club</span>
            <strong className="text-[22px]">You earned {pointsFor(booking.amount)} Club points</strong>
            <span className="text-sm text-[#D3DCEE]">Points are worth ₹1 each on your next stay.</span>
            <Link to="/club" className="mt-auto font-bold text-ember-200 no-underline">
              How the Club works →
            </Link>
          </section>
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/bookings" className="btn-navy">
          All my bookings
        </Link>
        {canCancel(booking) && (
          <button
            type="button"
            className="btn-outline text-ember-600"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm('Cancel this booking? Cancellation is free until 24 hours before check-in.')) return
              setBusy(true)
              try {
                await cancelBooking(booking.id)
                setBooking({ ...booking, status: 'cancelled' })
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy ? 'Cancelling…' : 'Cancel booking'}
          </button>
        )}
      </div>
    </div>
  )
}

/** List of the signed-in user's bookings: /bookings */
export default function MyBookings() {
  const { user, loading } = useAuth()
  const [list, setList] = useState<Booking[] | null>(null)
  const [tab, setTab] = useState<TripTab>('upcoming')
  const [q, setQ] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (user)
      listBookings(user.id)
        .then(setList)
        .catch((e) => {
          setError(e.message)
          setList([])
        })
  }, [user])

  if (!loading && !user) {
    return (
      <div className="container-page flex max-w-lg flex-col items-center gap-4 py-20 text-center">
        <BedDouble className="h-12 w-12 text-navy-800" aria-hidden="true" />
        <h1 className="text-2xl font-extrabold text-navy-800">Sign in to see your bookings</h1>
        <p className="text-ink-500">View, manage and cancel your stays in one place.</p>
        <Link to="/login?next=/bookings" className="btn-navy">
          Sign in
        </Link>
      </div>
    )
  }

  const today = todayISO()
  const inTab = (b: Booking, t: TripTab) => (t === 'cancelled' ? b.status === 'cancelled' : b.status === 'confirmed' && (t === 'upcoming' ? b.check_out >= today : b.check_out < today))
  const needle = q.trim().toLowerCase()
  const match = (b: Booking) => !needle || [b.id, b.hotel_name, b.hotel_city, b.guest_name, b.room_name].some((v) => (v ?? '').toLowerCase().includes(needle))
  const counts = { upcoming: 0, cancelled: 0, completed: 0 } as Record<TripTab, number>
  for (const b of list ?? []) for (const t of ['upcoming', 'cancelled', 'completed'] as TripTab[]) if (inTab(b, t)) counts[t]++
  const filtered = (list ?? []).filter((b) => inTab(b, tab) && match(b))
  const tone = tab === 'cancelled' ? 'border-l-[#EE9B2A]' : tab === 'completed' ? 'border-l-ink-400' : 'border-l-[#16A394]'

  return (
    <TripsShell tab={tab} onTab={setTab} counts={counts} query={q} onQuery={setQ} crumbTo="/account">
      {error && <p className="px-6 pt-4 text-sm font-semibold text-ember-600">{error}</p>}
      {!list ? (
        <Spinner label="Loading bookings" />
      ) : filtered.length === 0 ? (
        needle ? (
          <p className="p-10 text-center text-ink-500">No {tab} booking matches “{q}”. Try a booking ID, hotel or city.</p>
        ) : (
          <TripsEmpty tab={tab} planTo="/hotels" />
        )
      ) : (
        <div className="flex flex-col gap-3 p-4 sm:p-6">
          {filtered.map((b, i) => (
            <motion.div key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Link to={`/bookings/${b.id}`} state={{ booking: b }} className={`flex items-center gap-4 rounded-xl border border-line border-l-4 ${tone} p-4 text-ink-900 no-underline hover:shadow-card`}>
                <div className={`hidden h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:block ${tab === 'cancelled' ? 'grayscale' : tab === 'completed' ? 'grayscale-[40%]' : ''}`}>
                  <HotelArt hue={200 + i * 30} photo={bundledHotels.find((h) => h.slug === b.hotel_slug)?.photos?.[0]} label={b.hotel_name} />
                </div>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate">{b.hotel_name}</strong>
                  <span className="block text-sm text-ink-500">
                    {shortDate(b.check_in)} – {shortDate(b.check_out)} · {b.room_name}
                  </span>
                  <span className="font-mono text-xs text-ink-500">{b.id}</span>
                </div>
                <div className="text-right">
                  <strong className="block">{inr(b.amount)}</strong>
                  <span className={`text-xs font-bold ${b.status === 'cancelled' ? 'text-[#8A5A00]' : tab === 'completed' ? 'text-ink-500' : 'text-[#0F7C70]'}`}>
                    {b.status === 'cancelled' ? 'Cancelled' : tab === 'completed' ? 'Completed' : 'Confirmed'}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </TripsShell>
  )
}
