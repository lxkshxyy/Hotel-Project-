import { useRef, useState, type FormEvent } from 'react'
import { Check, Copy, Mail, MessageCircle, UserPlus, X } from 'lucide-react'
import { useAdmin } from '../context/Admin'
import { giveAccess, removeAccess, saveInndeskUrl, type Access, type Person } from '../lib/data'
import { ago, day } from '../lib/format'
import { AccessChip, Card, Empty, PageHead, PersonCell, TableBox } from '../components/ui'

type Tab = 'waiting' | 'approved' | 'blocked'
const TABS: [Tab, string][] = [['waiting', 'Waiting'], ['approved', 'Has access'], ['blocked', 'Removed']]
const EMPTY: Record<Tab, string> = {
  waiting: 'Nobody is waiting. A person who asks for access on InnDesk appears here.',
  approved: 'Nobody has access yet.',
  blocked: 'You have not removed anyone.',
}
const inTab = (a: Access, t: Tab) => a === t || (t === 'approved' && a === 'admin')
const nameOf = (p: Person) => p.fullName || p.email || 'This person'
interface Given { email: string; name: string; token: string }

/** Who may list and update hotels in InnDesk. The admin gives access by email and sends that person their link. */
export default function TeamAccess() {
  const { data, reload } = useAdmin()
  const d = data!
  const [tab, setTab] = useState<Tab>(() => (d.people.some((p) => p.access === 'waiting') ? 'waiting' : 'approved'))
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const [given, setGiven] = useState<Given | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const rows = d.people.filter((p) => inTab(p.access, tab))
  const listed = (p: Person) => (p.id ? d.hotels.filter((h) => h.ownerId === p.id).length : 0)

  async function run(key: string, work: () => Promise<void>) {
    setBusy(key)
    setMsg(null)
    try {
      await work()
      await reload()
      return true
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not save' })
      return false
    } finally {
      setBusy(null)
      setAsking(null)
    }
  }
  const give = (to: string, who: string) => run(to, async () => {
    setGiven(null)
    const token = await giveAccess(to, who)
    setGiven({ email: to, name: who, token })
  })
  const remove = (p: Person) => run(p.email!, async () => {
    await removeAccess(p.email!)
    setGiven((g) => (g?.email === p.email ? null : g))
    setMsg({ ok: true, text: `${nameOf(p)} can no longer list or update hotels, and their link has stopped working. Hotels already live stay live.` })
  })
  async function submit(e: FormEvent) {
    e.preventDefault()
    const to = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return setMsg({ ok: false, text: 'Enter a valid email address.' })
    if (await give(to, name.trim())) { setEmail(''); setName('') }
  }

  const buttons = (p: Person) => {
    if (p.access === 'admin') return <span className="text-xs font-semibold text-muted">Always on</span>
    const key = p.email!
    if (asking === key) return (
      <>
        <button type="button" autoFocus disabled={!!busy} onClick={() => void remove(p)} className="gb h-10 px-4 text-[13px] text-bad">{busy === key ? 'Removing…' : 'Yes, remove'}</button>
        <button type="button" disabled={!!busy} onClick={() => setAsking(null)} className="gb h-10 px-4 text-[13px]">Keep</button>
      </>
    )
    return (
      <>
        {p.access === 'approved'
          ? <button type="button" disabled={!!busy} aria-label={`Get the link for ${nameOf(p)}`} onClick={() => (p.token ? setGiven({ email: key, name: p.fullName ?? '', token: p.token }) : void give(key, ''))} className="gb h-10 px-4 text-[13px]">{busy === key ? 'Getting…' : 'Get link'}</button>
          : <button type="button" disabled={!!busy} aria-label={`Give access to ${nameOf(p)}`} onClick={() => void give(key, p.fullName ?? '')} className="gp h-10 px-4 text-[13px]">{busy === key ? 'Saving…' : 'Give access'}</button>}
        {p.access !== 'blocked' && <button type="button" disabled={!!busy} aria-label={`${p.access === 'waiting' ? 'Refuse' : 'Remove access for'} ${nameOf(p)}`} onClick={() => setAsking(key)} className="gb h-10 px-4 text-[13px] text-bad">{p.access === 'waiting' ? 'Refuse' : 'Remove'}</button>}
      </>
    )
  }

  return (
    <>
      <PageHead title="Team access" sub="Only people you give access to can open InnDesk and list or update hotels." />
      {!d.teamReady ? (
        <Card><Empty>Access links are not switched on yet. Run invite-access.sql once in the Supabase SQL editor, then refresh this page.</Empty></Card>
      ) : (
        <>
          <Card title="Give access to someone">
            <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-wrap items-end gap-3 px-5 pb-5">
              <label className="flex min-w-[220px] flex-[2] flex-col gap-1.5 text-[13px] font-bold">
                Their email
                <input type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="h-12 rounded-[14px] border border-line bg-white px-4 text-sm font-medium" />
              </label>
              <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-[13px] font-bold">
                Their name (optional)
                <input autoComplete="off" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="First and last name" className="h-12 rounded-[14px] border border-line bg-white px-4 text-sm font-medium" />
              </label>
              <button type="submit" disabled={!!busy} className="gp inline-flex h-12 items-center gap-2 px-6 text-[15px]"><UserPlus size={18} aria-hidden /> Give access</button>
            </form>
            {given && <LinkBox key={given.token} g={given} site={d.inndeskUrl} onSite={reload} onClose={() => setGiven(null)} />}
          </Card>
          <p role="status" className={`m-0 text-sm font-bold empty:hidden ${msg?.ok ? 'text-[#137A45]' : 'text-bad'}`}>{msg?.text}</p>

          <div className="seg self-start" role="group" aria-label="Show">
            {TABS.map(([t, label]) => (
              <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); setAsking(null) }}
                className={`h-10 px-3.5 text-[13px] ${tab === t ? 'bg-navy font-bold text-white' : 'font-semibold text-[#334A68]'}`}>
                {label} · {d.people.filter((p) => inTab(p.access, t)).length}
              </button>
            ))}
          </div>
          <Card>
            {rows.length === 0 ? <Empty>{EMPTY[tab]}</Empty> : (
              <>
                <ul className="m-0 list-none p-0 md:hidden">
                  {rows.map((p) => (
                    <li key={p.email ?? 'admin'} className="flex flex-col gap-3 border-b border-line p-4 last:border-0">
                      <div className="flex items-start justify-between gap-3"><PersonCell o={p} /><AccessChip a={p.access} /></div>
                      <div className="text-xs font-semibold text-muted">{listed(p)} hotels listed · {p.lastSignIn ? `Last login ${ago(p.lastSignIn)}` : 'Not logged in yet'}</div>
                      <div className="flex items-center gap-2">{buttons(p)}</div>
                    </li>
                  ))}
                </ul>
                <div className="hidden md:block">
                  <TableBox>
                    <table className="t">
                      <thead><tr><th scope="col" style={{ width: '34%' }}>Name and email</th><th scope="col">Hotels listed</th><th scope="col">Added</th><th scope="col">Last login</th><th scope="col">Access</th><th scope="col" style={{ width: '250px' }}><span className="sr-only">Change access</span></th></tr></thead>
                      <tbody>
                        {rows.map((p) => (
                          <tr key={p.email ?? 'admin'}>
                            <th scope="row"><PersonCell o={p} /></th>
                            <td>{listed(p)}</td>
                            <td className="whitespace-nowrap">{day(p.askedAt)}</td>
                            <td className="whitespace-nowrap">{p.lastSignIn ? ago(p.lastSignIn) : 'Not yet'}</td>
                            <td><AccessChip a={p.access} /></td>
                            <td><div className="flex items-center justify-end gap-2">{buttons(p)}</div></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableBox>
                </div>
              </>
            )}
          </Card>
        </>
      )}
    </>
  )
}

/** The link to send, with ways to send it. */
function LinkBox({ g, site, onSite, onClose }: { g: Given; site: string; onSite: () => Promise<unknown>; onClose: () => void }) {
  const link = `${site}/invite/${g.token}`
  const box = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)
  const [address, setAddress] = useState<string | null>(null)
  const [bad, setBad] = useState('')
  async function saveAddress(e: FormEvent) {
    e.preventDefault()
    setBad('')
    try {
      await saveInndeskUrl(address ?? '')
      await onSite()
      setAddress(null)
      setCopied(false)
    } catch (x) {
      setBad(x instanceof Error ? x.message : 'Could not save')
    }
  }
  const text = `Hi${g.name ? ` ${g.name}` : ''}, you now have access to TRPOTELS InnDesk. Open this link and sign in with ${g.email}: ${link}`
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      box.current?.select()
      setCopied(document.execCommand('copy'))
    }
  }
  return (
    <section aria-label="Link to send" className="mx-5 mb-5 rounded-[18px] bg-[#EFFAF3] p-4 shadow-[inset_0_0_0_1px_#BFE7CF]">
      <div className="flex items-start justify-between gap-3">
        <p role="status" className="m-0 text-[15px] font-bold text-[#0F5C34]">{g.name || g.email} has access. Send them this link.</p>
        <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-1 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0F5C34] hover:bg-white"><X size={17} /></button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <input ref={box} readOnly value={link} aria-label="Access link" onFocus={(e) => e.target.select()} className="h-11 min-w-[220px] flex-1 rounded-[14px] border border-[#BFE7CF] bg-white px-4 text-[13px] font-semibold text-ink" />
        <button type="button" onClick={() => void copy()} className="gp inline-flex h-11 items-center gap-2 px-5 text-sm">{copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? 'Copied' : 'Copy link'}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="gb inline-flex h-11 items-center gap-2 px-4 text-sm text-navy no-underline"><MessageCircle size={16} aria-hidden /> WhatsApp</a>
        <a href={`mailto:${g.email}?subject=${encodeURIComponent('Your access to TRPOTELS InnDesk')}&body=${encodeURIComponent(text)}`} className="gb inline-flex h-11 items-center gap-2 px-4 text-sm text-navy no-underline"><Mail size={16} aria-hidden /> Email</a>
      </div>
      <p className="mt-2.5 mb-0 text-[13px] font-medium text-[#2B5A41]">The link works only for <b className="break-all">{g.email}</b>. When they open it, InnDesk sends a 6-digit code to that email and they are in. No password.</p>
      {address === null ? (
        <p className="mt-1 mb-0 text-[13px] font-medium text-[#2B5A41]">InnDesk address: <b className="break-all">{site.replace('https://', '')}</b> <button type="button" onClick={() => setAddress(site.replace('https://', ''))} className="cursor-pointer font-bold text-[#0F5C34] underline">Change</button></p>
      ) : (
        <form onSubmit={(e) => void saveAddress(e)} noValidate className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <input autoFocus value={address} onChange={(e) => setAddress(e.target.value)} aria-label="InnDesk web address" aria-invalid={!!bad} className="h-10 min-w-[200px] flex-1 rounded-[14px] border border-[#BFE7CF] bg-white px-4 text-[13px] font-semibold text-ink" />
          <button type="submit" className="gb h-10 px-4 text-[13px]">Save address</button>
          <button type="button" onClick={() => { setAddress(null); setBad('') }} className="gb h-10 px-4 text-[13px]">Cancel</button>
          {bad && <p role="alert" className="m-0 w-full text-[13px] font-bold text-bad">{bad}</p>}
        </form>
      )}
    </section>
  )
}
