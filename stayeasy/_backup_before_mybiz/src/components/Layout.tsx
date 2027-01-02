import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, BedDouble, Briefcase, Building2, Home, Menu, Search, Ticket, User, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { site } from '../config/site'
import { useAccount } from '../context/AccountContext'
import { useAuth } from '../context/AuthContext'
import AccountMenu from './AccountMenu'
import { isDemoMode } from '../lib/supabase'
import InstallBanner from './InstallBanner'

export function Logo({ light = false, business = false }: { light?: boolean; business?: boolean }) {
  return (
    <Link to={business ? '/biz' : '/'} className="flex items-center gap-2.5 no-underline" aria-label={`${site.name} home`}>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-[10px] text-lg font-extrabold ${
          light ? 'bg-white text-navy-800' : 'bg-navy-800 text-white'
        }`}
      >
        S
      </span>
      <span className={`text-[22px] font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-800'}`}>{site.name}</span>
      {business && (
        <span className="rounded-md bg-navy-800 px-2 py-[3px] text-[11px] font-extrabold tracking-[0.06em] text-white">BUSINESS</span>
      )}
    </Link>
  )
}

const navLinks = [
  { to: '/hotels', label: 'Hotels' },
  { to: '/offers', label: 'Offers' },
  { to: '/club', label: 'StayEasy Club' },
  { to: '/business', label: 'For Business' },
]

const bizLinks = [
  { to: '/biz', label: 'Book travel', end: true },
  { to: '/biz/trips', label: 'Trips' },
  { to: '/biz/reports', label: 'Reports' },
  { to: '/biz/company', label: 'Company' },
]

/** Header shown when the Business account is switched on. No hotel-listing links here. */
function BizHeader() {
  const { company } = useAccount()
  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="hidden bg-navy-950 text-[13px] text-white md:block">
        <div className="container-page flex h-9 items-center justify-between">
          <span>
            Booking as <strong>{company?.name}</strong> · corporate rates on · GST invoices to {company?.gstin}
          </span>
          <a href={`tel:${site.supportPhone.replace(/\s/g, '')}`} className="text-white no-underline hover:underline">
            Business support {site.supportPhone}
          </a>
        </div>
      </div>
      <div className="container-page flex h-16 items-center gap-3 md:h-[72px] md:gap-6">
        <Logo business />
        <nav aria-label="Business" className="hidden items-center gap-1 md:flex">
          {bizLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 font-semibold no-underline transition-colors hover:bg-navy-50 ${isActive ? 'text-ember-600' : 'text-ink-900'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto hidden md:block">
          <AccountMenu />
        </div>
        <div className="ml-auto md:hidden">
          <AccountMenu compact />
        </div>
      </div>
    </header>
  )
}

function Header() {
  const { user } = useAuth()
  const { company } = useAccount()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="hidden bg-navy-800 text-[13px] text-white md:block">
        <div className="container-page flex h-9 items-center justify-between">
          <span>Book direct for the lowest price · Pay at hotel available</span>
          <span className="flex gap-5">
            <a href={`tel:${site.supportPhone.replace(/\s/g, '')}`} className="text-white no-underline hover:underline">
              {site.supportPhone}
            </a>
            <Link to={company ? '/biz' : '/login?type=business&next=/biz'} className="text-white no-underline hover:underline">
              {company ? `Switch to ${company.name}` : 'Business login'}
            </Link>
          </span>
        </div>
      </div>
      <div className="container-page flex h-16 items-center gap-6 md:h-[72px]">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 font-semibold no-underline transition-colors hover:bg-navy-50 ${isActive ? 'text-ember-600' : 'text-ink-900'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-3 md:flex">
          <Link to="/bookings" className="btn-outline">
            My bookings
          </Link>
          {user ? (
            <AccountMenu />
          ) : (
            <Link to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} className="btn-navy">
              Sign in
            </Link>
          )}
        </div>
        <button
          type="button"
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-xl text-navy-800 md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-white md:hidden"
          >
            <div className="container-page flex flex-col py-2">
              {navLinks.map((l) => (
                <Link key={l.to} to={l.to} className="rounded-lg px-2 py-3 font-semibold text-ink-900 no-underline">
                  {l.label}
                </Link>
              ))}
              {user ? (
                <div className="px-2 py-2">
                  <AccountMenu />
                </div>
              ) : (
                <Link to="/login" className="rounded-lg px-2 py-3 font-semibold text-ink-900 no-underline">
                  Sign in
                </Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

function TabLink({ to, label, icon, end }: { to: string; label: string; icon: ReactNode; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-1 py-1 text-[11px] font-bold no-underline ${isActive ? 'text-navy-800' : 'text-ink-500'}`
      }
    >
      {icon}
      {label}
    </NavLink>
  )
}

function MobileTabBar() {
  const { user } = useAuth()
  const { isBusiness } = useAccount()
  if (isBusiness)
    return (
      <nav
        aria-label="Business tabs"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 print:hidden border-t border-line bg-white/95 pt-2 backdrop-blur md:hidden"
        style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}
      >
        <TabLink to="/biz" end label="Book" icon={<Briefcase className="h-6 w-6" aria-hidden="true" />} />
        <TabLink to="/biz/trips" label="Trips" icon={<BedDouble className="h-6 w-6" aria-hidden="true" />} />
        <TabLink to="/biz/reports" label="Reports" icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />} />
        <TabLink to="/biz/company" label="Company" icon={<Building2 className="h-6 w-6" aria-hidden="true" />} />
      </nav>
    )
  return (
    <nav
      aria-label="App tabs"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 print:hidden border-t border-line bg-white/95 pt-2 backdrop-blur md:hidden"
      style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom))' }}
    >
      <TabLink to="/" end label="Home" icon={<Home className="h-6 w-6" aria-hidden="true" />} />
      <TabLink to="/hotels" label="Search" icon={<Search className="h-6 w-6" aria-hidden="true" />} />
      <TabLink to="/bookings" label="Bookings" icon={<BedDouble className="h-6 w-6" aria-hidden="true" />} />
      <TabLink
        to={user ? '/account' : '/login'}
        label={user ? 'Account' : 'Sign in'}
        icon={user ? <User className="h-6 w-6" aria-hidden="true" /> : <Ticket className="h-6 w-6" aria-hidden="true" />}
      />
    </nav>
  )
}

const footerCols = [
  { h: 'Company', links: [['About us', '/about'], ['Careers', '/about'], ['For Business', '/business']] },
  { h: 'Support', links: [['Help centre', '/help'], ['Manage booking', '/bookings'], ['Contact us', '/help'], ['FAQs', '/help']] },
  { h: 'Policies', links: [['Terms & conditions', '/policies'], ['Privacy policy', '/policies'], ['Cancellation policy', '/policies'], ['Guest policy', '/policies']] },
]

const seoCities = ['New Delhi', 'Mumbai', 'Bengaluru', 'Goa', 'Jaipur', 'Hyderabad', 'Pune', 'Kolkata']

function Footer() {
  return (
    <footer className="mt-16 bg-navy-950 print:hidden text-[#D3DCEE]">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo light />
          <p className="max-w-xs text-sm">Clean, comfortable rooms at honest prices. The same standard in every city.</p>
          <p className="text-sm">
            {site.supportPhone}
            <br />
            {site.supportEmail}
          </p>
        </div>
        {footerCols.map((c) => (
          <div key={c.h}>
            <h2 className="mb-3 text-sm font-bold tracking-wider text-white uppercase">{c.h}</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {c.links.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className="text-[#D3DCEE] no-underline hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page py-6 text-sm">
          <h2 className="mb-2 font-bold text-white">Hotels by city</h2>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {seoCities.map((c) => (
              <Link key={c} to={`/hotels?city=${encodeURIComponent(c)}`} className="text-[#D3DCEE] no-underline hover:text-white">
                Hotels in {c}
              </Link>
            ))}
          </p>
          <p className="mt-6 text-xs text-[#9FB0CF]">
            © {new Date().getFullYear()} {site.name}. All rights reserved.
            {isDemoMode && ' · Demo mode: sample hotels, bookings stay in this browser.'}
          </p>
        </div>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const { isBusiness } = useAccount()
  const checkout = pathname.startsWith('/checkout')
  const hideTabs = checkout || pathname.startsWith('/hotel/') || pathname.startsWith('/biz/hotel/') || pathname.startsWith('/biz/checkout')
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      {!checkout && (isBusiness ? <BizHeader /> : <Header />)}
      <main id="main" className={`flex-1 ${checkout ? '' : 'pb-tabbar'}`}>
        <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
          <Outlet />
        </motion.div>
      </main>
      {!checkout && <Footer />}
      {!hideTabs && <MobileTabBar />}
      <div className="print:hidden">
        <InstallBanner />
      </div>
    </div>
  )
}
