import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, CalendarDays, CircleCheck, IndianRupee, Receipt } from 'lucide-react'
import { useAdmin } from '../context/Admin'
import { checklist, doneCount, gstinState, isCounted, listingFor, perfFor } from '../lib/data'
import { ago, rupees, rupeesShort } from '../lib/format'
import { ApprovalChip, Card, DoneBar, Empty, PageHead, Stat, HotelCell } from '../components/ui'

const SITES = [
  { id: 'all', label: 'All sites' },
  { id: 'web', label: 'trpotels.com' },
  { id: 'agent', label: 'TripDesk' },
] as const

export default function Overview() {
  const { data } = useAdmin()
  const nav = useNavigate()
  const [site, setSite] = useState<(typeof SITES)[number]['id']>('all')
  const d = data!

  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const s = useMemo(() => {
    const since = Date.now() - 30 * 864e5
    const bookings = d.bookings.filter((b) => (site === 'all' || b.source === site) && new Date(b.createdAt).getTime() >= since)
    const ok = bookings.filter(isCounted)
    const pending = d.hotels.filter((h) => h.approval === 'pending')
    const oldest = [...pending].sort((a, b) => (a.updatedAt ?? '').localeCompare(b.updatedAt ?? ''))
    const live = d.hotels.filter((h) => h.published && h.approval === 'approved')
    const gstIssues = d.listings.filter((l) => gstinState(l.data.legal?.gstin) !== 'ok')
    return { bookings, ok, pending, oldest, live, gstIssues, value: ok.reduce((t, b) => t + b.amount, 0), paid: ok.reduce((t, b) => t + b.paidAmount, 0) }
  }, [d, site])

  const top = useMemo(
    () => s.live.map((h) => ({ h, p: perfFor(h.slug, d, 30) })).sort((a, b) => b.p.revenue - a.p.revenue || b.p.bookings - a.p.bookings).slice(0, 6),
    [s.live, d],
  )

  return (
    <>
      <PageHead
        title={hello}
        eyebrow={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        sub={s.pending.length ? <><b className="text-[#D9481F]">{s.pending.length} hotel{s.pending.length > 1 ? 's are' : ' is'}</b> waiting for your approval before going live on trpotels.com</> : 'No hotels are waiting for approval.'}
        right={
          <div role="group" aria-label="Website" className="seg">
            {SITES.map((x) => (
              <button key={x.id} type="button" onClick={() => setSite(x.id)} aria-pressed={site === x.id}
                className={`h-10 rounded-[10px] px-3.5 text-[13px] ${site === x.id ? 'bg-navy font-bold text-white' : 'font-semibold text-[#334A68]'}`}>
                {x.label}
              </button>
            ))}
          </div>
        }
      />

      <section aria-label="Key numbers" className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
        <Stat icon={CircleCheck} label="Waiting for approval" value={s.pending.length} tone="ember" note={s.oldest[0] ? `Oldest: ${ago(s.oldest[0].updatedAt)}` : 'All clear'}
          tip={s.oldest.length ? <><b className="mb-1.5 block text-[13px]">Waiting longest</b>{s.oldest.slice(0, 4).map((h) => <div key={h.slug}>{h.name} · {ago(h.updatedAt)}</div>)}</> : undefined} />
        <Stat icon={Building2} label="Live hotels" value={s.live.length} note={`${d.hotels.length} hotels in total`} />
        <Stat icon={CalendarDays} label="Bookings · 30 days" value={s.ok.length} note={`${s.bookings.length - s.ok.length} cancelled or unpaid`} />
        <Stat icon={IndianRupee} label="Booking value · 30 days" value={rupeesShort(s.value)} note={`Paid online ${rupees(s.paid)}`} />
        <Stat icon={Receipt} label="GST issues" value={s.gstIssues.length} tone="warn" note="GSTIN missing or wrong"
          tip={s.gstIssues.length ? <><b className="mb-1.5 block text-[13px]">Listings to fix</b>{s.gstIssues.slice(0, 5).map((l) => <div key={l.id}>{l.data.basics?.name ?? l.id}</div>)}{s.gstIssues.length > 5 && <div>+{s.gstIssues.length - 5} more</div>}</> : undefined} />
      </section>

      <Card title="Approval queue" right={<Link to="/approvals" className="text-sm font-bold">View all →</Link>}>
        {s.pending.length === 0 ? <Empty>Nothing to review right now.</Empty> : (
          <table className="t">
            <thead><tr><th scope="col" style={{ width: '34%' }}>Hotel</th><th scope="col" style={{ width: '16%' }}>Sent</th><th scope="col" style={{ width: '22%' }}>Details filled</th><th scope="col" style={{ width: '16%' }}>Status</th><th scope="col" style={{ width: '12%' }}><span className="sr-only">Open</span></th></tr></thead>
            <tbody>
              {s.oldest.slice(0, 5).map((h) => {
                const c = checklist(h, listingFor(h, d), d)
                return (
                  <tr key={h.slug} className="clickable" onClick={() => nav(`/approvals/${h.slug}`)}>
                    <th scope="row"><HotelCell name={h.name} city={h.city} photo={h.data?.photos?.[0]} /></th>
                    <td>{ago(h.updatedAt)}</td>
                    <td><DoneBar done={doneCount(c)} total={c.length} missing={c.filter((x) => x.state !== 'ok').map((x) => x.label)} /></td>
                    <td><ApprovalChip a={h.approval} /></td>
                    <td><Link to={`/approvals/${h.slug}`} className="font-bold" onClick={(e) => e.stopPropagation()}>Review</Link></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Hotel performance · last 30 days" right={<Link to="/performance" className="text-sm font-bold">Full report →</Link>}>
        {top.length === 0 ? <Empty>No live hotels yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="t">
              <thead><tr><th scope="col" style={{ width: '34%' }}>Hotel</th><th scope="col">Bookings</th><th scope="col">Room nights</th><th scope="col">Revenue</th><th scope="col">Cancelled</th><th scope="col">Rating</th></tr></thead>
              <tbody>
                {top.map(({ h, p }) => (
                  <tr key={h.slug}>
                    <th scope="row"><HotelCell name={h.name} city={h.city} photo={h.data?.photos?.[0]} /></th>
                    <td>{p.bookings}</td><td>{p.nights}</td><td><b>{rupees(p.revenue)}</b></td><td>{p.cancelled}</td>
                    <td>{p.rating ? `★ ${p.rating.toFixed(1)}` : <span className="text-muted">No reviews</span>}</td>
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
