import { useRef, useState } from 'react'
import { ArrowUp, ImagePlus, Star, Trash2 } from 'lucide-react'
import { photoTags } from '../../inndesk/options'
import { uploadPhoto, type Json } from '../../lib/edit'
import { Note, Panel, type SectionProps } from './kit'

export default function Photos({ L, edit, slug, onBusy }: SectionProps & { onBusy: (n: number) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [left, setLeft] = useState(0)
  const [err, setErr] = useState<string | null>(null)
  const [filter, setFilter] = useState('All')
  const photos = L.photos as Json[]
  const usedBy = (id: string) => (L.rooms as Json[]).filter((r) => r.photoId === id).map((r) => r.name)

  async function add(files: FileList | null) {
    if (!files?.length) return
    setErr(null)
    let n = files.length
    setLeft(n)
    onBusy(n)
    for (const file of Array.from(files)) {
      try {
        const p = await uploadPhoto(file, slug)
        edit((l) => { l.photos.push(p) })
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'A photo could not be uploaded.')
      }
      n -= 1
      setLeft(n)
      onBusy(n)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  const counts = Object.fromEntries(photoTags.map((t) => [t, photos.filter((p) => p.tag === t).length]))
  const shown = photos.map((p, i) => ({ p, i })).filter(({ p }) => filter === 'All' || p.tag === filter)

  return (
    <Panel title={`Photos · ${photos.length}`} sub="The first photo is the cover on trpotels.com. Change a photo’s type to put it in the right group for guests."
      right={
        <button type="button" className="gb inline-flex h-11 items-center gap-2 px-4 text-sm text-navy" onClick={() => fileRef.current?.click()} disabled={left > 0}>
          <ImagePlus size={17} aria-hidden /> {left ? `Uploading ${left}…` : 'Add photos'}
        </button>}>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void add(e.target.files)} />
      {err && <p role="alert" className="m-0 text-sm font-semibold text-bad">{err}</p>}
      {photos.length < 10 && <Note tone="warn">Guests should see at least 10 clear photos. This hotel has {photos.length}.</Note>}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Photo type">
        {['All', ...photoTags].map((t) => (
          <button key={t} type="button" role="tab" aria-selected={filter === t} onClick={() => setFilter(t)}
            className={`h-9 rounded-full border px-3.5 text-[13px] font-bold ${filter === t ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy'}`}>
            {t} {t === 'All' ? photos.length : counts[t]}
          </button>
        ))}
      </div>
      {shown.length === 0 ? <Note>No photos here yet.</Note> : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3 p-0">
          {shown.map(({ p, i }) => (
            <li key={p.id} className="overflow-hidden rounded-xl border border-line bg-white">
              <div className="relative">
                <img src={p.url} alt={`Photo ${i + 1}`} loading="lazy" className="block h-28 w-full object-cover" />
                {i === 0 && <span className="chip absolute top-2 left-2 bg-ember text-white">Cover</span>}
                {usedBy(p.id).length > 0 && <span className="chip absolute bottom-2 left-2 bg-white/90 text-navy" title={usedBy(p.id).join(', ')}>Room photo</span>}
              </div>
              <div className="flex flex-wrap items-center gap-1 p-2">
                <select aria-label={`Photo ${i + 1} type`} value={p.tag} onChange={(e) => edit((l) => { l.photos[i].tag = e.target.value })}
                  className="mb-1 h-9 w-full rounded-lg border border-line bg-white px-2 text-xs font-semibold">
                  {[...new Set([p.tag, ...photoTags])].map((t) => <option key={t}>{t}</option>)}
                </select>
                {i > 0 && (
                  <button type="button" title="Make cover photo" aria-label={`Make photo ${i + 1} the cover`} className="rounded-lg p-2 text-navy hover:bg-[#EEF1F6]"
                    onClick={() => edit((l) => { const [x] = l.photos.splice(i, 1); l.photos.unshift(x) })}><Star size={15} aria-hidden /></button>
                )}
                {i > 1 && (
                  <button type="button" title="Move left" aria-label={`Move photo ${i + 1} left`} className="rounded-lg p-2 text-navy hover:bg-[#EEF1F6]"
                    onClick={() => edit((l) => { [l.photos[i - 1], l.photos[i]] = [l.photos[i], l.photos[i - 1]] })}><ArrowUp size={15} className="-rotate-90" aria-hidden /></button>
                )}
                <button type="button" title="Remove photo" aria-label={`Remove photo ${i + 1}`} className="ml-auto rounded-lg p-2 text-bad hover:bg-[#FDE3E1]"
                  onClick={() => edit((l) => {
                    l.photos.splice(i, 1)
                    for (const r of l.rooms) if (r.photoId === p.id) delete r.photoId
                    for (const list of Object.values(l.amenityEntries ?? {}) as Json[][]) for (const en of list) en.photoIds = (en.photoIds ?? []).filter((x: string) => x !== p.id)
                  })}><Trash2 size={15} aria-hidden /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
