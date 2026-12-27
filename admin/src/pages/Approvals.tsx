import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ExternalLink, Pencil } from 'lucide-react'
import DeleteHotel from '../components/DeleteHotel'
import { useAdmin } from '../context/Admin'
import { Thumb } from '../components/Layout'
import { checklist, doneCount, listingFor, ownerFor, reviewHotel, type Approval, type Hotel } from '../lib/data'
import { ago, day } from '../lib/format'
import { mainSiteUrl } from '../lib/supabase'
import { ApprovalChip, Card, Chip, DoneBar, Empty, PageHead, stateTone } from '../components/ui'

const TABS: { id: Approval; label: string }[] = [
  { id: 'pending', label: 'Waiting' },
  { id: 'changes', label: 'Changes asked' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'approved', label: 'Approved' },
]

export default function Approvals() {
  const { data } = useAdmin()
  const d = data!
  const { slug } = useParams()
  const nav = useNavigate()
  const selected = d.hotels.find((h) => h.slug === slug)
  const [tab, setTab] = useState<Approval>(selected?.approval ?? 'pending')

  const rows = useMemo(
    () => d.hotels.filter((h) => h.approval === tab).sort((a, b) => (tab === 'pending' ? (a.updatedAt ?? '').localeCompare(b.updatedAt ?? '') : (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))),
    [d, tab],
  )
  const current = selected ?? rows[0]

  return (
    <>
      <PageHead title="Approval queue" sub="A hotel shows on trpotels.com only after you approve it." />
      {!d.hotels.some((h) => h.approvalLive) && (
        <p className="card m-0 border-[#F5C27A] bg-[#FFF8EC] p-4 text-sm font-semibold text-warn">
          The approval step is not switched on in the database yet, so hotels still go live by themselves. Statuses below are guessed from whether a hotel is live.
        </p>
      )}

      <div role="tablist" aria-label="Approval status" className="seg self-start">
        {TABS.map((t) => {
          const n = d.hotels.filter((h) => h.approval === t.id).length
          return (
            <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => { setTab(t.id); nav('/approvals') }}
              className={`h-10 rounded-[10px] px-3.5 text-[13px] ${tab === t.id ? 'bg-navy font-bold text-white' : 'font-semibold text-[#334A68]'}`}>
              {t.label} · {n}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <Card className="min-w-0 flex-[999_1_520px]">
          {rows.length === 0 ? <Empty>No hotels here.</Empty> : (
            <div className="max-lg:overflow-x-auto"><table className="t">
              <thead><tr><th scope="col" style={{ width: '36%' }}>Hotel</th><th scope="col" style={{ width: '18%' }}>Updated</th><th scope="col" style={{ width: '26%' }}>Details filled</th><th scope="col" style={{ width: '20%' }}>Live</th></tr></thead>
              <tbody>
                {rows.map((h) => {
                  const c = checklist(h, listingFor(h, d), d)
                  const on = current?.slug === h.slug
                  return (
                    <tr key={h.slug} className="clickable" style={on ? { background: 'rgba(228,87,46,.06)' } : undefined} onClick={() => nav(`/approvals/${h.slug}`)}>
                      <th scope="row"><span className="flex items-center gap-3"><Thumb src={h.data?.photos?.[0]} name={h.name} size={40} /><span className="min-w-0"><Link to={`/approvals/${h.slug}`} className="block font-bold no-underline" onClick={(e) => e.stopPropagation()}>{h.name}</Link><span className="block text-xs font-medium text-muted">{h.city}</span></span></span></th>
                      <td>{ago(h.updatedAt)}</td>
                      <td><DoneBar done={doneCount(c)} total={c.length} missing={c.filter((x) => x.state !== 'ok').map((x) => x.label)} /></td>
                      <td>{h.published ? <Chip tone="good">Turned on</Chip> : <Chip tone="plain">Draft / paused</Chip>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table></div>
          )}
        </Card>
        {current && <Review key={current.slug} hotel={current} />}
      </div>
    </>
  )
}

function Review({ hotel }: { hotel: Hotel }) {
  const { data, reload } = useAdmin()
  const d = data!
  const listing = listingFor(hotel, d)
  const owner = ownerFor(hotel, d)
  const checks = checklist(hotel, listing, d)
  const done = doneCount(checks)
  const [note, setNote] = useState(hotel.approvalNote ?? '')
  const [busy, setBusy] = useState<Approval | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const photos: { url?: string }[] = (listing?.data.photos ?? hotel.data.photos ?? []).filter((p: unknown) => typeof p === 'object' && p && (p as { url?: string }).url)

  async function decide(a: Approval) {
    if ((a === 'changes' || a === 'rejected') && !note.trim()) return setErr('Write a short note for the owner first.')
    setBusy(a)
    setErr(null)
    try {
      await reviewHotel(hotel.slug, a, note)
      await reload()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not save')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="card flex flex-[1_1_340px] flex-col gap-3.5 p-5" aria-label={`Review ${hotel.name}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[13px] font-semibold text-muted">Reviewing</div>
          <h2 className="m-0 mt-0.5 text-xl font-extrabold">{hotel.name}</h2>
          <div className="text-[13px] font-medium text-muted">{[hotel.city, owner?.fullName, owner?.email, owner?.phone].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <ApprovalChip a={hotel.approval} />
          <Link to={`/hotels/${hotel.slug}/edit`} className="gb inline-flex h-9 items-center gap-1.5 px-3 text-[13px] text-navy no-underline"><Pencil size={14} aria-hidden /> Edit details</Link>
        </div>
      </div>

      {photos.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {photos.slice(0, 6).map((p, i) => <img key={i} src={p.url} alt="" loading="lazy" className="h-16 w-24 flex-none rounded-lg object-cover" />)}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <div className="h-2 flex-1 rounded-full bg-[rgba(15,42,74,.08)]"><div className="h-2 rounded-full bg-ember" style={{ width: `${(done / checks.length) * 100}%` }} /></div>
        <b className="text-[13px]">{done} of {checks.length} done</b>
      </div>

      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm font-medium">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start justify-between gap-3">
            <span>{c.label}{c.detail && <span className="block text-xs text-muted">{c.detail}</span>}</span>
            <Chip tone={stateTone(c.state)}>{c.state === 'ok' ? '✓ OK' : c.state === 'check' ? '! Check' : '✕ Missing'}</Chip>
          </li>
        ))}
      </ul>

      {hotel.reviewedAt && (
        <p className="m-0 rounded-xl bg-[#F6F7FA] p-3 text-xs font-medium text-muted">
          Last decision {day(hotel.reviewedAt)}{hotel.approvalNote ? `: “${hotel.approvalNote}”` : ''}
        </p>
      )}

      <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">
        Note to the owner (needed for changes or reject)
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: please upload your GST certificate."
          className="resize-y rounded-xl border border-line bg-white p-3 text-sm font-medium text-ink" />
      </label>
      {err && <p className="m-0 text-sm font-semibold text-bad" role="alert">{err}</p>}

      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="gp h-[50px] flex-[1_1_100%] text-[15px]" disabled={!!busy || hotel.approval === 'approved'} onClick={() => void decide('approved')}>
          {busy === 'approved' ? 'Saving…' : hotel.approval === 'approved' ? 'Approved' : 'Approve & publish'}
        </button>
        <button type="button" className="gb h-12 flex-[1_1_130px] text-[15px] text-navy" disabled={!!busy} onClick={() => void decide('changes')}>{busy === 'changes' ? 'Saving…' : 'Ask for changes'}</button>
        <button type="button" className="gb h-12 flex-[1_1_110px] text-[15px] text-bad" disabled={!!busy} onClick={() => void decide('rejected')}>{busy === 'rejected' ? 'Saving…' : hotel.approval === 'approved' ? 'Take down' : 'Reject'}</button>
      </div>
      {hotel.published && hotel.approval === 'approved' && (
        <a href={`${mainSiteUrl}/hotel/${hotel.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold">
          View on trpotels.com <ExternalLink size={14} aria-hidden />
        </a>
      )}
      <DeleteHotel hotel={hotel} label="Delete this hotel" className="cursor-pointer self-start text-sm font-bold text-bad hover:underline" />
    </section>
  )
}
