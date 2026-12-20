import { useMemo, useState } from 'react'
import { useAdmin } from '../context/Admin'
import { perfFor } from '../lib/data'
import { pct, rupees } from '../lib/format'
import { Card, Empty, PageHead } from '../components/ui'

const RANGES = [{ d: 30, l: '30 days' }, { d: 90, l: '90 days' }, { d: 3650, l: 'All time' }]

export default function Performance() {
  const { data } = useAdmin()
  const d = data!
  const [range, setRange] = useState(30)
  const rows = useMemo(
    () => d.hotels.filter((h) => h.approval === 'approved').map((h) => ({ h, p: perfFor(h.slug, d, range) })).sort((a, b) => b.p.revenue - a.p.revenue || b.p.bookings - a.p.bookings),
    [d, range],
  )
  return (
    <>
      <PageHead title="Performance" sub="How each approved hotel is doing, ranked by revenue."
        right={
          <div role="group" aria-label="Period" className="flex gap-1 rounded-[14px] border border-line bg-white p-1">
            {RANGES.map((r) => (
              <button key={r.d} type="button" aria-pressed={range === r.d} onClick={() => setRange(r.d)}
                className={`h-10 rounded-[10px] px-3.5 text-[13px] ${range === r.d ? 'bg-navy font-bold text-white' : 'font-semibold text-[#334A68]'}`}>{r.l}</button>
            ))}
          </div>
        } />
      <Card>
        {rows.length === 0 ? <Empty>No approved hotels yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="t">
              <thead><tr><th scope="col">#</th><th scope="col" style={{ width: '30%' }}>Hotel</th><th scope="col">Bookings</th><th scope="col">Room nights</th><th scope="col">Revenue</th><th scope="col">Cancel %</th><th scope="col">Rating</th></tr></thead>
              <tbody>
                {rows.map(({ h, p }, i) => {
                  const cancel = pct(p.cancelled, p.bookings + p.cancelled)
                  return (
                    <tr key={h.slug}>
                      <td className="font-bold text-muted">{i + 1}</td>
                      <th scope="row">{h.name}<div className="text-xs font-medium text-muted">{h.city}</div></th>
                      <td>{p.bookings}</td><td>{p.nights}</td><td><b>{rupees(p.revenue)}</b></td>
                      <td className={cancel >= 15 ? 'font-bold text-bad' : ''}>{p.bookings + p.cancelled ? `${cancel}%` : '—'}</td>
                      <td>{p.rating ? `★ ${p.rating.toFixed(1)} (${p.reviews})` : <span className="text-muted">No reviews</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
