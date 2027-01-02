import { motion } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import HotelArt from '../../components/HotelArt'
import { RatingBadge, Reveal } from '../../components/ui'
import { useAccount } from '../../context/AccountContext'
import { bizCategories, bizCheapest, bizRules, bookingForOptions, categoryHotels, cityLimit, hotelRoomsFree, metroCities, type BookingFor } from '../../data/business'
import { cities, hotels } from '../../data/hotels'
import { creditUsed, listBizBookings, roomNights } from '../../lib/bizApi'
import { addDays, dayMonth, inr, plural, todayISO } from '../../lib/format'
import { bizQuery, LimitChip, Pill, StatCard, type BizSearch } from './shared'

export default function BizHome() {
  const { company } = useAccount()
  const c = company!
  const navigate = useNavigate()
  const [s, setS] = useState<BizSearch>(() => {
    const checkIn = addDays(todayISO(), 7)
    return { city: 'New Delhi', checkIn, checkOut: addDays(checkIn, 2), rooms: 1, bookingFor: 'Myself', cat: '' }
  })
  const trips = useMemo(() => listBizBookings(c), [c])
  const month = new Date().toISOString().slice(0, 7)
  const monthTrips = trips.filter((b) => b.status === 'confirmed' && b.createdAt.startsWith(month))
  const monthSpend = monthTrips.reduce((t, b) => t + b.total, 0)
  const monthNights = monthTrips.reduce((t, b) => t + roomNights(b), 0)
  const creditLeft = c.creditLimit - creditUsed(c, trips)
  const upcoming = trips.filter((b) => b.status === 'confirmed' && b.checkOut >= todayISO()).sort((a, b) => a.checkIn.localeCompare(b.checkIn))
  const deals = hotels.filter((h) => c.negotiated[h.slug])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    navigate(`/biz/hotels?${bizQuery(s)}`)
  }
  const setRooms = (n: number) => {
    const rooms = Math.max(1, Math.min(bizRules.maxRooms, n))
    setS((p) => ({ ...p, rooms, bookingFor: rooms > 1 && p.bookingFor === 'Myself' ? 'My team' : p.bookingFor }))
  }

  return (
    <div>
      <section className="bg-navy-800 text-white">
        <div className="container-page flex flex-col gap-6 pt-10 pb-11">
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold tracking-[0.08em] text-[#F6B98A] uppercase">{c.name} · Corporate rates on</span>
            <h1 className="text-[30px] leading-tight font-extrabold tracking-tight sm:text-[36px]">Book work stays for you or your team</h1>
            <p className="max-w-2xl text-[#C9D2E3]">Company prices, GST invoices and a nightly spending limit on every hotel. Book one room or a whole team in one go.</p>
          </div>

          <form onSubmit={submit} className="flex flex-wrap items-stretch gap-3 rounded-2xl bg-white p-4 text-ink-900 shadow-float">
            <label className="flex min-w-[200px] flex-[2_1_200px] flex-col gap-1 rounded-xl border border-line-strong px-3.5 py-2.5 text-xs font-bold text-ink-500">
              CITY
              <select
                value={s.city}
                onChange={(e) => setS({ ...s, city: e.target.value })}
                className="bg-transparent text-base font-bold text-ink-900 focus:outline-none"
              >
                <option value="">All cities</option>
                {cities.map((x) => (
                  <option key={x.name}>{x.name}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-[150px] flex-[1_1_150px] flex-col gap-1 rounded-xl border border-line-strong px-3.5 py-2.5 text-xs font-bold text-ink-500">
              CHECK-IN
              <input
                type="date"
                min={todayISO()}
                value={s.checkIn}
                onChange={(e) => {
                  const checkIn = e.target.value
                  if (!checkIn) return
                  setS({ ...s, checkIn, checkOut: s.checkOut <= checkIn ? addDays(checkIn, 1) : s.checkOut })
                }}
                className="bg-transparent text-base font-bold text-ink-900 focus:outline-none"
              />
            </label>
            <label className="flex min-w-[150px] flex-[1_1_150px] flex-col gap-1 rounded-xl border border-line-strong px-3.5 py-2.5 text-xs font-bold text-ink-500">
              CHECK-OUT
              <input
                type="date"
                min={addDays(s.checkIn, 1)}
                value={s.checkOut}
                onChange={(e) => e.target.value && setS({ ...s, checkOut: e.target.value })}
                className="bg-transparent text-base font-bold text-ink-900 focus:outline-none"
              />
            </label>
            <div className="flex min-w-[230px] flex-[1.4_1_230px] flex-col gap-1 rounded-xl border border-line-strong px-3.5 py-2.5">
              <span className="text-xs font-bold text-ink-500">ROOMS · TRAVELLERS</span>
              <div className="flex items-center gap-2.5">
                <button type="button" aria-label="One room fewer" onClick={() => setRooms(s.rooms - 1)} disabled={s.rooms <= 1} className="h-8 w-8 rounded-lg border border-line-strong text-lg font-bold text-navy-800 disabled:opacity-40">
                  −
                </button>
                <strong className="flex-1 text-center text-[15px] whitespace-nowrap" aria-live="polite">
                  {plural(s.rooms, 'room')} · {plural(s.rooms, 'person', 'people')}
                </strong>
                <button type="button" aria-label="One room more" onClick={() => setRooms(s.rooms + 1)} disabled={s.rooms >= bizRules.maxRooms} className="h-8 w-8 rounded-lg border border-line-strong text-lg font-bold text-navy-800 disabled:opacity-40">
                  +
                </button>
              </div>
            </div>
            <label className="flex min-w-[170px] flex-[1_1_170px] flex-col gap-1 rounded-xl border border-line-strong px-3.5 py-2.5 text-xs font-bold text-ink-500">
              BOOKING FOR
              <select
                value={s.bookingFor}
                onChange={(e) => setS({ ...s, bookingFor: e.target.value as BookingFor })}
                className="bg-transparent text-base font-bold text-ink-900 focus:outline-none"
              >
                {bookingForOptions.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn-primary min-h-14 flex-[0_1_150px] text-base">
              <Search className="h-5 w-5" aria-hidden="true" /> Search
            </button>
          </form>
          {s.rooms >= bizRules.teamFrom && (
            <span className="text-sm font-semibold text-[#F6B98A]">
              {s.rooms >= bizRules.quoteFrom ? `${bizRules.quoteFrom} or more rooms: hotels send a group quote.` : `${bizRules.teamFrom} or more rooms: team slab pricing applies automatically.`}
            </span>
          )}
        </div>
      </section>

      <div className="container-page flex flex-col gap-10 pt-7 pb-16">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Company nightly limit"
            value={
              <>
                {inr(c.limitMetro)} <span className="text-sm font-semibold text-ink-500">/ night in metros</span>
              </>
            }
            note={`${inr(c.limitOther)} in other cities · rooms above it are flagged, not blocked`}
          />
          <StatCard label="Company billing" value="Monthly credit" note={`${inr(creditLeft)} left of ${inr(c.creditLimit)} · GST invoices to ${c.gstin}`} />
          <StatCard label="This month" value={`${inr(monthSpend)} spent`}>
            <Link to="/biz/reports" className="text-sm font-bold no-underline">
              {plural(monthNights, 'room-night')} · open reports →
            </Link>
          </StatCard>
        </div>

        <section aria-labelledby="cat-h" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="cat-h" className="section-title">
                Hotels for work trips
              </h2>
              <p className="text-ink-500">The business catalog replaces leisure categories like beaches and couple stays.</p>
            </div>
            <Link to={`/biz/hotels?${bizQuery({ ...s, city: '' })}`} className="font-bold no-underline">
              See all hotels →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bizCategories.map((cat, i) => {
              const list = categoryHotels(cat.id)
              const from = Math.min(...list.map((h) => bizCheapest(c, h, 1).rate))
              return (
                <Reveal key={cat.id} delay={i * 0.04}>
                  <Link to={`/biz/hotels?${bizQuery({ ...s, city: '', cat: cat.id })}`} className="card group flex h-full flex-col overflow-hidden text-ink-900 no-underline">
                    <div className="relative h-[140px] overflow-hidden">
                      <img src={cat.photo} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <span className="absolute bottom-2.5 left-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-navy-800">
                        {cat.id === 'team' ? 'Bulk rooms' : cat.id === 'meetings' ? 'Meeting room' : plural(list.length, 'hotel')}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1 px-4 pt-3.5 pb-4">
                      <strong className="text-[17px]">{cat.title}</strong>
                      <span className="text-[13.5px] text-ink-500">{cat.description}</span>
                      <span className="mt-auto pt-1.5 text-sm font-bold text-navy-800">
                        {cat.id === 'team' ? `Extra ${bizRules.teamOff * 100}% off from ${bizRules.teamFrom} rooms` : cat.id === 'meetings' ? `From ${inr(from)} corporate · hall on request` : `From ${inr(from)} corporate`}
                      </span>
                    </div>
                  </Link>
                </Reveal>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="city-h" className="flex flex-col gap-4">
          <h2 id="city-h" className="section-title">
            Work cities
          </h2>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
            {cities
              .filter((x) => metroCities.includes(x.name))
              .map((x) => (
                <Link key={x.name} to={`/biz/hotels?${bizQuery({ ...s, city: x.name, cat: '' })}`} className="group relative block h-36 w-40 shrink-0 overflow-hidden rounded-2xl no-underline sm:w-auto">
                  <img src={x.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
                  <span className="absolute bottom-2.5 left-3 flex flex-col text-white">
                    <strong>{x.name}</strong>
                    <span className="text-xs text-[#D3DCEE]">Limit {inr(cityLimit(c, x.name))} / night</span>
                  </span>
                </Link>
              ))}
          </div>
        </section>

        <section aria-labelledby="deal-h" className="flex flex-col gap-4">
          <div>
            <h2 id="deal-h" className="section-title">
              Negotiated for {c.name.split(' ')[0]}
            </h2>
            <p className="text-ink-500">Hotels with a company-specific rate on top of the standard corporate discount.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {deals.map((h) => {
              const { plans, rate } = bizCheapest(c, h, 1)
              return (
                <motion.div key={h.slug} whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
                  <Link to={`/biz/hotel/${h.slug}?${bizQuery({ ...s, city: h.city })}`} className="card group flex h-full flex-col overflow-hidden text-ink-900 no-underline">
                    <div className="relative h-40">
                      <HotelArt hue={h.hue} photo={h.photos?.[0]} label={`${h.name} exterior`} />
                      <span className="absolute top-3 left-3">
                        <Pill tone="solid">{c.name.split(' ')[0]} rate</Pill>
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-4">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="leading-snug">{h.name}</strong>
                        <RatingBadge rating={h.rating} />
                      </div>
                      <span className="text-[13.5px] text-ink-500">
                        {h.area}, {h.city}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <LimitChip over={rate > cityLimit(c, h.city)} />
                        <Pill>GST invoice</Pill>
                        <Pill>{hotelRoomsFree(h)} rooms free</Pill>
                      </div>
                      <div className="mt-auto flex items-baseline gap-2 border-t border-[#EEF1F6] pt-2">
                        <strong className="text-xl">{inr(rate)}</strong>
                        <span className="text-[13px] text-ink-500 line-through">{inr(plans.pub)}</span>
                        <span className="text-xs text-ink-500">/ night + GST</span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="team-h" className="card flex flex-wrap items-center gap-6 p-6">
          <div className="flex flex-[1_1_340px] flex-col gap-2">
            <h2 id="team-h" className="text-[22px] font-extrabold text-navy-800">
              Booking for a team? The more rooms, the lower the rate.
            </h2>
            <p className="text-ink-500">Same hotel, same dates, one booking. Assign each room to a colleague at checkout.</p>
            <Link to={`/biz/hotels?${bizQuery({ ...s, rooms: 6, bookingFor: 'My team', cat: 'team' })}`} className="btn-primary mt-1.5 self-start">
              Plan a team stay <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid flex-[1_1_420px] gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1 rounded-[14px] border border-line p-3.5">
              <span className="text-[13px] font-bold text-ink-500">1–{bizRules.teamFrom - 1} ROOMS</span>
              <strong className="text-lg leading-tight">Corporate rate</strong>
              <span className="text-[13px] text-ink-500">{bizRules.corporateOff * 100}% off public</span>
            </div>
            <div className="flex flex-col gap-1 rounded-[14px] border-2 border-navy-800 bg-[#EEF3FC] p-[13px]">
              <span className="text-[13px] font-bold text-navy-800">
                {bizRules.teamFrom}–{bizRules.quoteFrom - 1} ROOMS
              </span>
              <strong className="text-lg leading-tight">Extra {bizRules.teamOff * 100}% off</strong>
              <span className="text-[13px] text-ink-700">on the corporate rate</span>
            </div>
            <div className="flex flex-col gap-1 rounded-[14px] border border-line p-3.5">
              <span className="text-[13px] font-bold text-ink-500">{bizRules.quoteFrom}+ ROOMS</span>
              <strong className="text-lg leading-tight">Group quote</strong>
              <span className="text-[13px] text-ink-500">hotel sends a price</span>
            </div>
          </div>
        </section>

        <section aria-labelledby="trips-h" className="flex flex-col gap-3">
          <div className="flex items-end justify-between gap-2">
            <h2 id="trips-h" className="section-title">
              Upcoming trips
            </h2>
            <Link to="/biz/trips" className="font-bold no-underline">
              All trips →
            </Link>
          </div>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="bg-mist text-left text-[12.5px] text-ink-500">
                  <th className="px-4 py-2.5">Hotel</th>
                  <th className="px-4 py-2.5">Dates</th>
                  <th className="px-4 py-2.5">Rooms</th>
                  <th className="px-4 py-2.5">Total</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-ink-500">
                      No upcoming trips yet.
                    </td>
                  </tr>
                )}
                {upcoming.slice(0, 5).map((b) => (
                  <tr key={b.id} className="border-t border-[#EEF1F6]">
                    <td className="px-4 py-3 font-semibold">
                      <Link to={`/biz/trips#${b.id}`} className="text-ink-900 no-underline hover:text-navy-800">
                        {b.hotelName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {dayMonth(b.checkIn)} – {dayMonth(b.checkOut)}
                    </td>
                    <td className="px-4 py-3">
                      {plural(b.lines.length, 'room')} · {b.lines.length === 1 ? b.lines[0].traveller : b.costCentre.split(' · ')[1] + ' team'}
                    </td>
                    <td className="px-4 py-3 font-semibold">{inr(b.total)}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-leaf-50 px-2.5 py-[3px] text-xs font-bold text-leaf-700">Confirmed</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
