import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminProvider, useAdmin } from './context/Admin'
import Layout from './components/Layout'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Approvals from './pages/Approvals'
import Hotels from './pages/Hotels'
import Bookings from './pages/Bookings'
import Tax from './pages/Tax'
import Team from './pages/Team'
import TeamAccess from './pages/TeamAccess'
import Performance from './pages/Performance'
import Activity from './pages/Activity'
// The edit page carries InnDesk's long amenity and rule lists, so it loads only when opened.
const EditHotel = lazy(() => import('./pages/EditHotel'))

function Gate() {
  const { access, data, error } = useAdmin()
  if (access === 'checking') return <div className="p-10 text-center font-semibold text-muted">Loading…</div>
  if (access !== 'admin') return <Login />
  if (error) return <div className="p-10 text-center font-semibold text-bad">{error}</div>
  if (!data) return <div className="p-10 text-center font-semibold text-muted">Loading your data…</div>
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="approvals/:slug" element={<Approvals />} />
        <Route path="hotels" element={<Hotels />} />
        <Route path="hotels/:slug/edit" element={<Suspense fallback={<p className="text-sm font-semibold text-muted">Opening the editor…</p>}><EditHotel /></Suspense>} />
        <Route path="bookings" element={<Bookings />} />
        <Route path="tax" element={<Tax />} />
        <Route path="team" element={<Team />} />
        <Route path="access" element={<TeamAccess />} />
        <Route path="owners" element={<Navigate to="/team" replace />} />
        <Route path="performance" element={<Performance />} />
        <Route path="activity" element={<Activity />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <AdminProvider>
      <Gate />
    </AdminProvider>
  )
}
