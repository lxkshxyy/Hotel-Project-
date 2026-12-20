import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, Building2, CalendarDays, CircleCheck, History, LayoutGrid, LogOut, Receipt, RefreshCw, Users } from 'lucide-react'
import { useAdmin } from '../context/Admin'

export default function Layout() {
  const { data, session, signOut, reload, loading } = useAdmin()
  const waiting = data?.hotels.filter((h) => h.approval === 'pending').length ?? 0
  const items = [
    { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/approvals', label: 'Approval queue', icon: CircleCheck, badge: waiting },
    { to: '/hotels', label: 'All hotels', icon: Building2 },
    { to: '/bookings', label: 'Bookings', icon: CalendarDays },
    { to: '/tax', label: 'Tax & GST', icon: Receipt },
    { to: '/owners', label: 'Hotel owners', icon: Users },
    { to: '/performance', label: 'Performance', icon: BarChart3 },
    { to: '/activity', label: 'Activity log', icon: History },
  ]
  return (
    <div className="flex min-h-screen flex-wrap gap-5 p-5">
      <nav aria-label="Admin" className="flex w-full flex-col gap-0.5 rounded-[20px] bg-navy px-3.5 py-6 md:sticky md:top-5 md:h-[calc(100vh-40px)] md:w-[250px]">
        <div className="flex items-center gap-2.5 px-3 pb-6">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-ember text-lg font-extrabold text-white">T</span>
          <div>
            <div className="text-lg font-extrabold tracking-[.06em] text-white">TRPOTELS</div>
            <div className="text-[11px] font-semibold text-[#9FB2CF]">Admin control centre</div>
          </div>
        </div>
        {items.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-[11px] text-sm font-semibold no-underline ${isActive ? 'bg-ember text-white hover:text-white' : 'text-[#C7D3E6] hover:bg-white/10 hover:text-white'}`
            }
          >
            <Icon size={18} aria-hidden />
            {label}
            {!!badge && <span className="chip ml-auto bg-ember text-white">{badge}</span>}
          </NavLink>
        ))}
        <div className="mt-auto flex items-center gap-2.5 border-t border-white/10 px-3 pt-4">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-white">{session?.user.email}</div>
            <div className="text-xs text-[#9FB2CF]">Admin</div>
          </div>
          <button type="button" onClick={() => void reload()} aria-label="Refresh data" title="Refresh data" className="rounded-lg p-2 text-[#C7D3E6] hover:bg-white/10 hover:text-white">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button type="button" onClick={() => void signOut()} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-[#C7D3E6] hover:bg-white/10 hover:text-white">
            <LogOut size={16} />
          </button>
        </div>
      </nav>
      <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-5 pt-1.5">
        <Outlet />
      </main>
    </div>
  )
}
