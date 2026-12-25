import { UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAdmin } from '../context/Admin'
import { ago, day } from '../lib/format'
import { AccessChip, Card, Empty, PageHead, PersonCell, TableBox } from '../components/ui'

/** Everyone who signs in to InnDesk to list hotels, by name and sign-in email. */
export default function Team() {
  const { data } = useAdmin()
  const d = data!
  return (
    <>
      <PageHead title="Hotel team" sub={`${d.owners.length} ${d.owners.length === 1 ? 'person lists' : 'people list'} hotels through InnDesk`}
        right={<Link to="/access" className="gp inline-flex h-11 items-center gap-2 px-5 text-sm no-underline"><UserPlus size={17} aria-hidden /> Give access</Link>} />
      <Card>
        {d.owners.length === 0 ? <Empty>Nobody has signed in to InnDesk yet.</Empty> : (
          <TableBox>
            <table className="t">
              <thead><tr><th scope="col" style={{ width: '34%' }}>Name and email</th><th scope="col">Phone</th><th scope="col">Hotels listed</th><th scope="col">Live</th><th scope="col">Last login</th><th scope="col">Joined</th><th scope="col">Access</th></tr></thead>
              <tbody>
                {d.owners.map((o) => {
                  const hs = d.hotels.filter((h) => h.ownerId === o.id)
                  return (
                    <tr key={o.id}>
                      <th scope="row"><PersonCell o={o} /></th>
                      <td>{o.phone || '—'}</td>
                      <td>{hs.length}</td>
                      <td>{hs.filter((h) => h.published && h.approval === 'approved').length}</td>
                      <td className="whitespace-nowrap">{ago(o.lastSignIn)}</td>
                      <td className="whitespace-nowrap">{day(o.createdAt)}</td>
                      <td>{o.access ? <AccessChip a={o.access} /> : '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableBox>
        )}
      </Card>
    </>
  )
}
