import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAdmin } from '../context/Admin'
import { deleteHotel, ownerFor, upcomingBookings, type Hotel } from '../lib/data'
import { ago } from '../lib/format'

/** "Delete" with a question first. Removes the hotel from trpotels.com, this panel and InnDesk. */
export default function DeleteHotel({ hotel, className = '', label = 'Delete' }: { hotel: Hotel; className?: string; label?: string }) {
  const { data, reload } = useAdmin()
  const nav = useNavigate()
  const box = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const coming = upcomingBookings(hotel.slug, data!)
  const by = ownerFor(hotel, data!)?.fullName
  const past = data!.bookings.filter((b) => b.hotelSlug === hotel.slug).length - coming

  const twin = data!.hotels.some((h) => h.slug !== hotel.slug && h.name.trim().toLowerCase() === hotel.name.trim().toLowerCase())

  function ask() {
    setErr('')
    setOpen(true)
    box.current?.showModal()
  }
  async function remove() {
    setBusy(true)
    setErr('')
    try {
      await deleteHotel(hotel.slug)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not delete the hotel')
      setBusy(false)
      return
    }
    box.current?.close()
    nav('/hotels', { state: { deleted: hotel.name } })
    await reload()
  }

  return (
    <>
      <button type="button" aria-label={`Delete ${hotel.name}`} onClick={ask} className={className}>{label}</button>
      <dialog ref={box} onClose={() => setOpen(false)} onCancel={(e) => busy && e.preventDefault()} aria-label={`Delete ${hotel.name}`}
        className="m-auto w-[min(460px,calc(100vw-32px))] rounded-[22px] border-0 bg-white p-6 text-left text-ink shadow-[0_30px_80px_rgba(15,42,74,.35)] backdrop:bg-[rgba(15,42,74,.45)]">
        {open && (
          <>
            <h2 className="m-0 text-xl font-extrabold">Delete this hotel?</h2>
            <p className="mt-1 mb-0 text-[15px] font-bold">{hotel.name}{hotel.city && <span className="font-medium text-muted"> · {hotel.city}</span>}</p>
            <p className="mt-0.5 mb-0 text-[13px] font-medium text-muted">{by && `Listed by ${by} · `}Updated {ago(hotel.updatedAt)}{twin && '. Another hotel here has the same name, so check this is the right one.'}</p>
            {coming > 0 ? (
              <p className="mt-4 mb-0 rounded-xl bg-[#FDF0EE] p-3.5 text-sm font-medium text-bad">
                {coming === 1 ? '1 guest has a booking' : `${coming} bookings are`} still to come here, so it can’t be deleted yet. You can take it off the site now with <Link to={`/approvals/${hotel.slug}`} onClick={() => box.current?.close()} className="font-bold text-bad">Take down</Link>, and delete it after the stay.
              </p>
            ) : (
              <ul className="mt-4 mb-0 list-disc space-y-1.5 pl-5 text-sm font-medium text-[#334A68]">
                <li>It goes off trpotels.com at once.</li>
                <li>It leaves this panel and the InnDesk of the person who listed it.</li>
                <li>{past > 0 ? `Its ${past === 1 ? 'old booking stays' : `${past} old bookings stay`} in Bookings.` : 'It has no bookings.'}</li>
              </ul>
            )}
            {err && <p role="alert" className="mt-4 mb-0 text-sm font-bold text-bad">{err}</p>}
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button type="button" autoFocus disabled={busy} onClick={() => box.current?.close()} className="gb h-12 px-6 text-[15px] text-navy">{coming > 0 ? 'Close' : 'Keep it'}</button>
              {coming === 0 && <button type="button" disabled={busy} onClick={() => void remove()} className="gp h-12 px-6 text-[15px]">{busy ? 'Deleting…' : 'Yes, delete it'}</button>}
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
