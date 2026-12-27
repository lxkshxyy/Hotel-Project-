import { useAdmin } from '../context/Admin'
import { day } from '../lib/format'
import { Card, Empty, PageHead } from '../components/ui'

const WORD: Record<string, string> = { approved: 'Approved', changes: 'Asked for changes', rejected: 'Rejected / took down', pending: 'Moved back to waiting', edited: 'Edited details', deleted: 'Deleted the hotel', access_given: 'Gave access', access_removed: 'Removed access' }

export default function Activity() {
  const { data } = useAdmin()
  const d = data!
  return (
    <>
      <PageHead title="Activity log" sub="Every approval and access decision, and when it was made." />
      <Card>
        {d.actions.length === 0 ? <Empty>No decisions yet.</Empty> : (
          <table className="t">
            <thead><tr><th scope="col">When</th><th scope="col">Hotel or person</th><th scope="col">Decision</th><th scope="col" style={{ width: '34%' }}>Note</th></tr></thead>
            <tbody>
              {d.actions.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap">{day(a.createdAt)}</td>
                  <th scope="row">{a.hotelSlug && a.action !== 'deleted' ? d.hotels.find((h) => h.slug === a.hotelSlug)?.name ?? a.hotelSlug : a.note}</th>
                  <td>{WORD[a.action] ?? a.action}</td>
                  <td className="text-muted">{(a.hotelSlug && a.action !== 'deleted' && a.note) || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  )
}
