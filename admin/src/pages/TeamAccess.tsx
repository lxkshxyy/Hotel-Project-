import { useState } from 'react'
import { useAdmin } from '../context/Admin'
import { setAccess, type Access, type Owner } from '../lib/data'
import { ago, day } from '../lib/format'
import { AccessChip, Card, Empty, PageHead, PersonCell, TableBox } from '../components/ui'

type Tab = 'waiting' | 'approved' | 'blocked'
const TABS: [Tab, string][] = [['waiting', 'Waiting'], ['approved', 'Has access'], ['blocked', 'Removed']]
const EMPTY: Record<Tab, string> = {
  waiting: 'Nobody is waiting. A new person appears here after signing in to InnDesk for the first time.',
  approved: 'Nobody has access yet.',
  blocked: 'You have not removed anyone.',
}
const inTab = (a: Access | null, t: Tab) => a === t || (t === 'approved' && a === 'admin')

/** Who may list and update hotels in InnDesk. New logins wait here until an admin approves them. */
export default function TeamAccess() {
  const { data, reload } = useAdmin()
  const d = data!
  const [tab, setTab] = useState<Tab>(() => (d.owners.some((o) => o.access === 'waiting') ? 'waiting' : 'approved'))
  const [busy, setBusy] = useState<string | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const rows = d.owners.filter((o) => inTab(o.access, tab))

  async function decide(o: Owner, status: 'approved' | 'blocked') {
    setBusy(o.id)
    setMsg(null)
    try {
      await setAccess(o.id, status)
      await reload()
      const who = o.fullName || o.email
      setMsg({ ok: true, text: status === 'approved' ? `${who} can now list and update hotels in InnDesk.` : `${who} can no longer list or update hotels. Hotels already live stay live.` })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not save' })
    } finally {
      setBusy(null)
      setAsking(null)
    }
  }

  const buttons = (o: Owner) => {
    const who = o.fullName || o.email
    if (o.access === 'admin') return <span className="text-xs font-semibold text-muted">Admin login</span>
    if (asking === o.id) return (
      <>
        <button type="button" autoFocus disabled={!!busy} onClick={() => void decide(o, 'blocked')} className="gb h-10 px-4 text-[13px] text-bad">{busy === o.id ? 'Removing…' : 'Yes, remove'}</button>
        <button type="button" disabled={!!busy} onClick={() => setAsking(null)} className="gb h-10 px-4 text-[13px]">Keep</button>
      </>
    )
    return (
      <>
        {o.access !== 'approved' && <button type="button" disabled={!!busy} aria-label={`Give access to ${who}`} onClick={() => void decide(o, 'approved')} className="gp h-10 px-4 text-[13px]">{busy === o.id ? 'Saving…' : 'Give access'}</button>}
        {o.access !== 'blocked' && <button type="button" disabled={!!busy} aria-label={`${o.access === 'waiting' ? 'Refuse' : 'Remove access for'} ${who}`} onClick={() => setAsking(o.id)} className="gb h-10 px-4 text-[13px] text-bad">{o.access === 'waiting' ? 'Refuse' : 'Remove access'}</button>}
      </>
    )
  }
  const listed = (o: Owner) => d.hotels.filter((h) => h.ownerId === o.id).length

  return (
    <>
      <PageHead title="Team access" sub="People can list and update hotels in InnDesk only after you approve their login." />
      {!d.teamReady ? (
        <Card><Empty>Access control is not switched on yet. Run team-access.sql once in the Supabase SQL editor, then refresh this page.</Empty></Card>
      ) : (
        <>
          <div className="seg self-start" role="group" aria-label="Show">
            {TABS.map(([t, label]) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); setAsking(null) }}
                className={`h-10 px-3.5 text-[13px] ${tab === t ? 'bg-navy font-bold text-white' : 'font-semibold text-[#334A68]'}`}>
                {label} · {d.owners.filter((o) => inTab(o.access, t)).length}
              </button>
            ))}
          </div>
          <p role="status" className={`m-0 text-sm font-bold empty:hidden ${msg?.ok ? 'text-[#137A45]' : 'text-bad'}`}>{msg?.text}</p>
          <Card>
            {rows.length === 0 ? <Empty>{EMPTY[tab]}</Empty> : (
              <>
              <ul className="m-0 list-none p-0 md:hidden">
                {rows.map((o) => (
                  <li key={o.id} className="flex flex-col gap-3 border-b border-line p-4 last:border-0">
                    <div className="flex items-start justify-between gap-3"><PersonCell o={o} /><AccessChip a={o.access!} /></div>
                    <div className="text-xs font-semibold text-muted">{listed(o)} hotels listed · Last login {ago(o.lastSignIn)}</div>
                    <div className="flex items-center gap-2">{buttons(o)}</div>
                  </li>
                ))}
              </ul>
              <div className="hidden md:block"><TableBox>
                <table className="t">
                  <thead><tr><th scope="col" style={{ width: '34%' }}>Name and email</th><th scope="col">Hotels listed</th><th scope="col">First login</th><th scope="col">Last login</th><th scope="col">Access</th><th scope="col" style={{ width: '250px' }}><span className="sr-only">Change access</span></th></tr></thead>
                  <tbody>
                    {rows.map((o) => (
                        <tr key={o.id}>
                          <th scope="row"><PersonCell o={o} /></th>
                          <td>{listed(o)}</td>
                          <td className="whitespace-nowrap">{day(o.createdAt)}</td>
                          <td className="whitespace-nowrap">{ago(o.lastSignIn)}</td>
                          <td><AccessChip a={o.access!} /></td>
                          <td>
                            <div className="flex items-center justify-end gap-2">{buttons(o)}</div>
                          </td>
                        </tr>
                    ))}
                  </tbody>
                </table>
              </TableBox></div>
              </>
            )}
          </Card>
        </>
      )}
    </>
  )
}
