import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, createMemoryRouter, Link, Navigate, RouterProvider } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { Spinner } from './components/ui'
import { SessionProvider } from './context/Session'
import Landing from './pages/Landing'

const Properties = lazy(() => import('./pages/Properties'))
const PropertyOverview = lazy(() => import('./pages/PropertyOverview'))
const Wizard = lazy(() => import('./pages/Wizard'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Reservations = lazy(() => import('./pages/Reservations'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Section = lazy(() => import('./pages/Section'))
const PartnerHelp = lazy(() => import('./pages/PartnerHelp'))
const PropertyBookings = lazy(() => import('./pages/PropertyBookings'))
const PropertyInfo = lazy(() => import('./pages/PropertyInfo'))
const Reviews = lazy(() => import('./pages/Reviews'))
const Payments = lazy(() => import('./pages/Payments'))
const RatesInventory = lazy(() => import('./pages/RatesInventory'))
const Payouts = lazy(() => import('./pages/Payouts'))
const Settings = lazy(() => import('./pages/Settings'))
const Help = lazy(() => import('./pages/Help'))

const s = (el: ReactNode) => <Suspense fallback={<Spinner />}>{el}</Suspense>

function NotFound() {
  return (
    <div className="container-page flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-pine-950">Page not found</h1>
      <Link to="/app" className="btn-primary">
        Go to your panel
      </Link>
    </div>
  )
}

// The single-file review demo (VITE_SINGLE) has no real address, so it routes in memory. It opens on the page
// being reviewed (VITE_DEMO_START, set when the demo is built) or else on My Properties.
const makeRouter: typeof createBrowserRouter = import.meta.env.VITE_SINGLE ? (r) => createMemoryRouter(r, { initialEntries: [(import.meta.env.VITE_DEMO_START as string | undefined) || '/app/properties'] }) : createBrowserRouter
const router = makeRouter([
  { path: '/', element: <Landing /> },
  { path: '/login', element: <Landing /> },
  { path: '/signup', element: <Landing /> },
  { path: '/invite/:token', element: <Landing /> },
  { path: '/welcome', element: <Navigate to="/app" replace /> },
  {
    path: '/app',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/app/properties" replace /> },
      { path: 'properties', element: s(<Properties />) },
      { path: 'properties/:id', element: s(<PropertyOverview />) },
      { path: 'properties/:id/edit', element: s(<Wizard />) },
      { path: 'properties/:id/analytics', element: s(<Analytics />) },
      { path: 'properties/:id/reservations', element: s(<PropertyBookings />) },
      { path: 'properties/:id/section/:slug', element: s(<Section />) },
      { path: 'properties/:id/info/:page', element: s(<PropertyInfo />) },
      { path: 'properties/:id/reviews', element: s(<Reviews />) },
      { path: 'properties/:id/rates', element: s(<RatesInventory />) },
      { path: 'properties/:id/rates/hourly', element: s(<RatesInventory />) },
      { path: 'properties/:id/payments/:page', element: s(<Payments />) },
      { path: 'properties/:id/help', element: s(<PartnerHelp />) },
      { path: 'properties/:id/help/:slug', element: s(<PartnerHelp />) },
      { path: 'calendar', element: s(<Calendar />) },
      { path: 'reservations', element: s(<Reservations />) },
      { path: 'payouts', element: s(<Payouts />) },
      { path: 'settings', element: s(<Settings />) },
      { path: 'help', element: s(<Help />) },
    ],
  },
  { path: '*', element: <NotFound /> },
])

export default function App() {
  return (
    <SessionProvider>
      <RouterProvider router={router} />
    </SessionProvider>
  )
}
