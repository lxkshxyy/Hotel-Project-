import { useAdmin } from '../context/Admin'
import { day } from '../lib/format'
import { Card, Empty, PageHead } from '../components/ui'

const WORD: Record<string, string> = { approved: 'Approved', changes: 'Asked for changes', rejected: 'Rejected / took down', pending: 'Moved back to waiting' }

export default function Activity() {
  const { data } = useAdmin()
  const d = data!
  return (
    <>
      <PageHead title="Activity log" sub="Every approval decision, who made it and when." />
      <Card>
        {d.actions.length === 0 ? <Empty>No decisions yet.</Empty> : (
          <table className="t">
            <thead><tr><th scope="col">When</th><th scope="col">Admin</th><th scope="col">Hotel</th><th scope="col">Decision</th><th scope="col" style={{ width: '34%' }}>Note</th></tr></thead>
            <tbody>
              {d.actions.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap">{day(a.createdAt)}</td>
                  <td>{a.adminEmail ?? '—'}</td>
                  <th scope="row">{d.hotels.find((h) => h.slug === a.hotelSlug)?.name ?? a.hotelSlug}</th>
                  <td>{WORD[a.action] ?? a.action}</td>
                  <td className="text-muted">{a.note ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
