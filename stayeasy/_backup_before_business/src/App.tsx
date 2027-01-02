import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import { AuthProvider } from './context/AuthContext'
import Home from './pages/Home'

// Split the less-visited pages into their own chunks so the home page loads fast.
const Results = lazy(() => import('./pages/Results'))
const HotelDetail = lazy(() => import('./pages/HotelDetail'))
const Checkout = lazy(() => import('./pages/Checkout'))
const Login = lazy(() => import('./pages/Login'))
const MyBookings = lazy(() => import('./pages/Bookings'))
const BookingDetail = lazy(() => import('./pages/Bookings').then((m) => ({ default: m.BookingDetail })))
const info = (name: 'Offers' | 'Club' | 'Business' | 'Partner' | 'About' | 'Help' | 'Policies' | 'Account' | 'NotFound') =>
  lazy(() => import('./pages/Info').then((m) => ({ default: m[name] })))

const Offers = info('Offers')
const Club = info('Club')
const Business = info('Business')
const Partner = info('Partner')
const About = info('About')
const Help = info('Help')
const Policies = info('Policies')
const Account = info('Account')
const NotFound = info('NotFound')

const s = (el: React.ReactNode) => <Suspense fallback={<Spinner />}>{el}</Suspense>

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/hotels', element: s(<Results />) },
      { path: '/hotel/:slug', element: s(<HotelDetail />) },
      { path: '/checkout', element: s(<Checkout />) },
      { path: '/login', element: s(<Login />) },
      { path: '/bookings', element: s(<MyBookings />) },
      { path: '/bookings/:id', element: s(<BookingDetail />) },
      { path: '/account', element: s(<Account />) },
      { path: '/offers', element: s(<Offers />) },
      { path: '/club', element: s(<Club />) },
      { path: '/business', element: s(<Business />) },
      { path: '/partner', element: s(<Partner />) },
      { path: '/about', element: s(<About />) },
      { path: '/help', element: s(<Help />) },
      { path: '/policies', element: s(<Policies />) },
      { path: '*', element: s(<NotFound />) },
    ],
  },
])

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
