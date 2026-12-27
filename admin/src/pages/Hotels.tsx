import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAdmin } from '../context/Admin'
import { checklist, doneCount, listingFor, ownerFor } from '../lib/data'
import { ago } from '../lib/format'
import DeleteHotel from '../components/DeleteHotel'
import { ApprovalChip, Card, Chip, DoneBar, Empty, PageHead, HotelCell, PersonCell } from '../components/ui'

export default function Hotels() {
  const { data } = useAdmin()
  const d = data!
  const nav = useNavigate()
  const deleted = (useLocation().state as { deleted?: string } | null)?.deleted
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return d.hotels.filter((h) => !s || `${h.name} ${h.city} ${ownerFor(h, d)?.fullName ?? ''} ${ownerFor(h, d)?.email ?? ''}`.toLowerCase().includes(s))
  }, [d, q])

  return (
    <>
      <PageHead title="All hotels" sub={`${d.hotels.length} hotels · ${d.hotels.filter((h) => h.published && h.approval === 'approved').length} showing on trpotels.com`}
        right={<input aria-label="Search hotels" placeholder="Search hotel, city, name, email" value={q} onChange={(e) => setQ(e.target.value)} className="h-12 w-[260px] rounded-[14px] border border-line bg-white px-4 text-sm" />} />
      {deleted && <p role="status" className="fixed right-6 bottom-6 left-6 z-50 m-0 ml-auto flex w-fit max-w-[440px] items-center gap-3 rounded-[18px] bg-navy py-3 pr-3 pl-5 text-sm font-bold text-white shadow-[0_16px_40px_rgba(15,42,74,.35)]">{deleted} was deleted from trpotels.com, this panel and InnDesk.<button type="button" aria-label="Close" onClick={() => nav('/hotels', { replace: true })} className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"><X size={17} aria-hidden /></button></p>}
      <Card>
        {rows.length === 0 ? <Empty>No hotels match.</Empty> : (
          <div className="max-lg:overflow-x-auto"><table className="t">
            <thead><tr><th scope="col" style={{ width: '26%' }}>Hotel</th><th scope="col" style={{ width: '20%' }}>Listed by</th><th scope="col" style={{ width: '16%' }}>Details filled</th><th scope="col" style={{ width: '14%' }}>Approval</th><th scope="col" style={{ width: '12%' }}>On site</th><th scope="col" style={{ width: '10%' }}>Updated</th><th scope="col"><span className="sr-only">Edit or delete</span></th></tr></thead>
            <tbody>
              {rows.map((h) => {
                const c = checklist(h, listingFor(h, d), d)
                const o = ownerFor(h, d)
                return (
                  <tr key={h.slug} className="clickable" onClick={() => nav(`/approvals/${h.slug}`)}>
                    <th scope="row"><HotelCell name={h.name} city={h.city} photo={h.data?.photos?.[0]} /></th>
                    <td><PersonCell o={o} plain /></td>
                    <td><DoneBar done={doneCount(c)} total={c.length} missing={c.filter((x) => x.state !== 'ok').map((x) => x.label)} /></td>
                    <td><ApprovalChip a={h.approval} /></td>
                    <td>{h.published && h.approval === 'approved' ? <Chip tone="good">Live</Chip> : <Chip tone="plain">Hidden</Chip>}</td>
                    <td>{ago(h.updatedAt)}</td>
                    <td onClick={(e) => e.stopPropagation()} className="cursor-default">
                      <span className="flex items-center gap-4">
                        <Link to={`/hotels/${h.slug}/edit`} className="font-bold">Edit</Link>
                        <DeleteHotel hotel={h} className="cursor-pointer font-bold text-bad hover:underline" />
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
        )}
      </Card>
    </>
  )
}
