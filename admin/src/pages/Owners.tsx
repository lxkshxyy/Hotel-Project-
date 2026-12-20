import { useAdmin } from '../context/Admin'
import { day } from '../lib/format'
import { Card, Empty, PageHead } from '../components/ui'

export default function Owners() {
  const { data } = useAdmin()
  const d = data!
  return (
    <>
      <PageHead title="Hotel owners" sub={`${d.owners.length} owner accounts on InnDesk`} />
      <Card>
        {d.owners.length === 0 ? <Empty>No owner accounts yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="t">
              <thead><tr><th scope="col" style={{ width: '26%' }}>Owner</th><th scope="col">Phone</th><th scope="col">Business</th><th scope="col">Hotels</th><th scope="col">Live</th><th scope="col">Joined</th></tr></thead>
              <tbody>
                {d.owners.map((o) => {
                  const hs = d.hotels.filter((h) => h.ownerId === o.id)
                  return (
                    <tr key={o.id}>
                      <th scope="row">{o.fullName || 'No name'}</th>
                      <td>{o.phone || '—'}</td>
                      <td>{o.businessName || '—'}</td>
                      <td>{hs.length}</td>
                      <td>{hs.filter((h) => h.published && h.approval === 'approved').length}</td>
                      <td>{day(o.createdAt)}</td>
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
