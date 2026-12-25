import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, Building2, CalendarDays, CircleCheck, History, KeyRound, LayoutGrid, LogOut, Menu, Receipt, RefreshCw, Search, Users } from 'lucide-react'
import { useAdmin } from '../context/Admin'
import { demo } from '../lib/supabase'

/**
 * Sidebar sits flush on the left edge. It starts folded to icons; clicking the logo opens the full
 * panel with labels (and folds it again). On phones it opens over the page from the menu button.
 */
export default function Layout() {
  const { data, signOut, reload, loading } = useAdmin()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const waiting = data?.hotels.filter((h) => h.approval === 'pending').length ?? 0
  const asking = data?.people.filter((o) => o.access === 'waiting').length ?? 0
  const items = [
    { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/approvals', label: 'Approval queue', icon: CircleCheck, badge: waiting },
    { to: '/hotels', label: 'All hotels', icon: Building2 },
    { to: '/bookings', label: 'Bookings', icon: CalendarDays },
    { to: '/tax', label: 'Tax & GST', icon: Receipt },
    { to: '/team', label: 'Hotel team', icon: Users },
    { to: '/access', label: 'Team access', icon: KeyRound, badge: asking },
    { to: '/performance', label: 'Performance', icon: BarChart3 },
    { to: '/activity', label: 'Activity log', icon: History },
  ]
  // On phones the open panel covers the page, so close it after moving to another page.
  useEffect(() => { if (window.matchMedia('(max-width: 767px)').matches) setOpen(false) }, [loc.pathname])

  return (
    <div className={`shell ${open ? 'is-open' : ''}`}>
      <aside className="side" aria-label="Admin">
        <button type="button" className="side-logo" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="side-nav"
          title={open ? 'Fold the menu' : 'Open the menu'}>
          <span aria-hidden className="logo-mark">T</span>
          <span className="side-text">
            <span className="block text-[17px] font-extrabold tracking-[.06em] text-white">TRPOTELS</span>
            <span className="block text-[11px] font-semibold text-[#93A6C4]">Admin control centre</span>
          </span>
        </button>
        <nav id="side-nav" className="side-nav">
          {items.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `side-link tip ${isActive ? 'is-active' : ''}`} aria-label={open ? undefined : label}>
              <span className="relative flex shrink-0">
                <Icon size={19} aria-hidden />
                {!!badge && <span className="side-dot" aria-hidden />}
              </span>
              <span className="side-text flex-1">{label}</span>
              {!!badge && <span className="side-text chip bg-ember text-white">{badge}</span>}
              {!open && <span className="pop side-pop" role="tooltip">{label}{badge ? ` · ${badge}` : ''}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <button type="button" onClick={() => void signOut()} className="side-link tip w-full" aria-label={open ? undefined : 'Sign out'}>
            <LogOut size={19} aria-hidden className="shrink-0" />
            <span className="side-text">Sign out</span>
            {!open && <span className="pop side-pop" role="tooltip">Sign out</span>}
          </button>
        </div>
      </aside>
      <button type="button" className="scrim" aria-label="Close the menu" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-btn shrink-0 md:hidden" onClick={() => setOpen(true)} aria-label="Open the menu"><Menu size={20} /></button>
          <HotelSearch />
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {demo && <span className="chip dot hidden! bg-[#FFF3DC] text-[#8A4B00] lg:inline-flex!">Demo copy · nothing is saved online</span>}
            <button type="button" onClick={() => void reload()} className="icon-btn tip" aria-label="Refresh data">
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
              <span className="pop right" role="tooltip">Load the latest data</span>
            </button>
            <span className="flex items-center gap-2.5 rounded-full bg-white py-1 pr-3.5 pl-1 shadow-[0_1px_2px_rgba(16,24,40,.06),0_0_0_1px_rgba(15,42,74,.06)]">
              <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-[13px] font-extrabold text-white">A</span>
              <span className="text-[13px] font-bold">Admin</span>
            </span>
          </div>
        </header>
        <main className="flex min-w-0 flex-col gap-6 px-5 pt-2 pb-10 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Jump straight to any hotel: type part of its name or city. Ctrl/⌘ + K focuses it. */
function HotelSearch() {
  const { data } = useAdmin()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState(false)
  const [at, setAt] = useState(0)
  const box = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.current?.focus() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t || !data) return []
    return data.hotels.filter((h) => `${h.name} ${h.city}`.toLowerCase().includes(t)).slice(0, 7)
  }, [q, data])
  const go = (slug: string) => { nav(`/approvals/${slug}`); setQ(''); box.current?.blur() }
  return (
    <div className="relative w-full max-w-[420px]">
      <Search size={17} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
      <input ref={box} type="search" role="combobox" aria-expanded={focus && hits.length > 0} aria-controls="hotel-hits" aria-label="Search hotels"
        placeholder="Search hotels by name or city" value={q} onChange={(e) => { setQ(e.target.value); setAt(0) }}
        onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, hits.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)) }
          if (e.key === 'Enter' && hits[at]) go(hits[at].slug)
          if (e.key === 'Escape') { setQ(''); box.current?.blur() }
        }}
        className="h-11 w-full rounded-full border-0 bg-white pr-14 pl-10 text-sm font-medium text-ink shadow-[0_1px_2px_rgba(16,24,40,.06),0_0_0_1px_rgba(15,42,74,.06)] outline-none placeholder:text-[#8A97AB] focus:shadow-[0_0_0_3px_rgba(228,87,46,.25)]" />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md bg-[#F1F4F8] px-1.5 py-0.5 text-[11px] font-bold text-muted sm:block">Ctrl K</kbd>
      {focus && q.trim() && (
        <ul id="hotel-hits" role="listbox" className="menu absolute top-[calc(100%+8px)] right-0 left-0 z-40 m-0 list-none p-1.5">
          {hits.length === 0 && <li className="px-3 py-2.5 text-sm font-medium text-muted">No hotel matches “{q}”.</li>}
          {hits.map((h, i) => (
            <li key={h.slug} role="option" aria-selected={i === at}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(h.slug)} onMouseEnter={() => setAt(i)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left ${i === at ? 'bg-[#F1F4F8]' : ''}`}>
                <Thumb src={h.data?.photos?.[0]} name={h.name} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{h.name}</span>
                  <span className="block text-xs font-medium text-muted">{h.city}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Thumb({ src, name, size = 36 }: { src?: string; name: string; size?: number }) {
  const [bad, setBad] = useState(false)
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)
  const initials = name.replace(/^TRPOTELS\s+(Formerly\s+)?/i, '').trim().slice(0, 1).toUpperCase() || 'H'
  return src && !bad
    ? <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className="shrink-0 rounded-[10px] object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden className="flex shrink-0 items-center justify-center rounded-[10px] text-sm font-extrabold text-white" style={{ width: size, height: size, background: `hsl(${hue} 45% 48%)` }}>{initials}</span>
}
