import { useMemo, useState } from 'react'
import { useAdmin } from '../context/Admin'
import { isCounted } from '../lib/data'
import { day, rupees } from '../lib/format'
import { Card, Chip, Empty, PageHead, Stat } from '../components/ui'

const STATUS: Record<string, 'good' | 'warn' | 'bad' | 'plain'> = { confirmed: 'good', completed: 'good', pending: 'warn', cancelled: 'bad' }

export default function Bookings() {
  const { data } = useAdmin()
  const d = data!
  const [status, setStatus] = useState('all')
  const [source, setSource] = useState('all')
  const rows = useMemo(() => d.bookings.filter((b) => (status === 'all' || b.status === status) && (source === 'all' || b.source === source)), [d, status, source])
  const ok = d.bookings.filter(isCounted)
  const statuses = [...new Set(d.bookings.map((b) => b.status))]

  return (
    <>
      <PageHead title="Bookings" sub="Every booking from trpotels.com and TripDesk."
        right={
          <div className="flex flex-wrap gap-2.5">
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-12 rounded-[14px] border border-line bg-white px-3 text-sm font-semibold">
              <option value="all">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select aria-label="Website" value={source} onChange={(e) => setSource(e.target.value)} className="h-12 rounded-[14px] border border-line bg-white px-3 text-sm font-semibold">
              <option value="all">All sites</option><option value="web">trpotels.com</option><option value="agent">TripDesk</option>
            </select>
          </div>
        } />
      <section className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
        <Stat label="Confirmed bookings" value={ok.length} note={`${d.bookings.length} in total`} />
        <Stat label="Booking value" value={rupees(ok.reduce((t, b) => t + b.amount, 0))} note="Confirmed only" />
        <Stat label="Paid online" value={rupees(ok.reduce((t, b) => t + b.paidAmount, 0))} note="Rest is paid at the hotel" />
        <Stat label="Tax on bookings" value={rupees(ok.reduce((t, b) => t + b.tax, 0))} note="GST shown to guests" />
      </section>
      <Card>
        {rows.length === 0 ? <Empty>No bookings match.</Empty> : (
          <div className="overflow-x-auto">
            <table className="t">
              <thead><tr><th scope="col">Booking</th><th scope="col">Hotel</th><th scope="col">Guest</th><th scope="col">Stay</th><th scope="col">Payment</th><th scope="col">Amount</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">{b.id}<div className="text-xs font-medium text-muted">{day(b.createdAt)} · {b.source === 'agent' ? 'TripDesk' : 'trpotels.com'}</div></th>
                    <td>{b.hotelName}<div className="text-xs text-muted">{b.hotelCity}</div></td>
                    <td>{b.guestName || '—'}<div className="text-xs text-muted">{b.guests} guest{b.guests > 1 ? 's' : ''} · {b.rooms} room{b.rooms > 1 ? 's' : ''}</div></td>
                    <td className="whitespace-nowrap">{day(b.checkIn)}<div className="text-xs text-muted">{b.nights} night{b.nights > 1 ? 's' : ''}</div></td>
                    <td>{b.payMode === 'now' ? 'Pay now' : 'Pay at hotel'}{b.paidAmount > 0 && <div className="text-xs text-muted">Paid {rupees(b.paidAmount)}</div>}</td>
                    <td><b>{rupees(b.amount)}</b><div className="text-xs text-muted">Tax {rupees(b.tax)}</div></td>
                    <td><Chip tone={STATUS[b.status] ?? 'plain'}>{b.status}</Chip></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
