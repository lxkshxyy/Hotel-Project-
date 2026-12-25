import { useAdmin } from '../context/Admin'
import { gstinState, misplacedGstin, isCounted, type Listing } from '../lib/data'
import { rupees } from '../lib/format'
import { Card, Chip, Empty, PageHead, Stat } from '../components/ui'

const up = (v: unknown) => String(v ?? '').trim().toUpperCase()

export default function Tax() {
  const { data } = useAdmin()
  const d = data!
  const rows = d.listings.map((l: Listing) => {
    const legal = l.data.legal ?? {}
    const slug = l.slug ?? l.id
    const bs = d.bookings.filter((b) => b.hotelSlug === slug && isCounted(b))
    return { l, legal, gst: gstinState(legal.gstin), pan: up(legal.pan), tax: bs.reduce((t, b) => t + b.tax, 0), sales: bs.reduce((t, b) => t + b.amount, 0) }
  })
  const bad = rows.filter((r) => r.gst !== 'ok')

  return (
    <>
      <PageHead title="Tax & GST" sub="GST and PAN details each owner gave in InnDesk, and the tax charged on their bookings." />
      <section className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
        <Stat label="Listings" value={rows.length} note="From InnDesk" />
        <Stat label="GSTIN looks right" value={rows.length - bad.length} />
        <Stat label="GSTIN missing or wrong" value={bad.length} tone="warn" note="Ask these owners to fix it" />
        <Stat label="Tax charged on bookings" value={rupees(rows.reduce((t, r) => t + r.tax, 0))} note="Confirmed bookings" />
      </section>
      <p className="card m-0 p-4 text-sm font-medium text-muted">
        “Looks right” means the GSTIN has the correct format. It has not been checked on the GST portal yet, and this page can't see whether owners file their returns. Ask your CA which GST and TCS/TDS rules apply to TRPOTELS as a booking platform.
      </p>
      <Card>
        {rows.length === 0 ? <Empty>No InnDesk listings yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="t">
              <thead><tr><th scope="col" style={{ width: '26%' }}>Hotel</th><th scope="col">Legal name</th><th scope="col">GSTIN</th><th scope="col">PAN</th><th scope="col">Sales</th><th scope="col">Tax charged</th></tr></thead>
              <tbody>
                {rows.map(({ l, legal, gst, pan, tax, sales }) => (
                  <tr key={l.id}>
                    <th scope="row">{l.data.basics?.name || <span className="text-muted">Untitled draft</span>}<div className="text-xs font-medium text-muted">{l.data.location?.city ?? ''} · {l.status}</div></th>
                    <td>{legal.legalName || <span className="text-muted">—</span>}</td>
                    <td><div className="font-mono text-xs">{up(legal.gstin) || '—'}</div><Chip tone={gst === 'ok' ? 'good' : gst === 'check' ? 'warn' : 'bad'}>{gst === 'ok' ? 'Format OK' : gst === 'check' ? 'Wrong format' : 'Missing'}</Chip>{gst !== 'ok' && misplacedGstin(legal) && <div className="mt-1 text-xs font-semibold text-warn">A GSTIN was typed in another field</div>}</td>
                    <td className="font-mono text-xs">{pan ? `${pan.slice(0, 3)}•••${pan.slice(-2)}` : '—'}</td>
                    <td>{rupees(sales)}</td>
                    <td><b>{rupees(tax)}</b></td>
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
