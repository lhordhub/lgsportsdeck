import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import AuthCallback from './pages/AuthCallback'
import AccountSettings from './pages/AccountSettings'
import ProtectedRoute from './components/ProtectedRoute'
import PublicOnlyRoute from './components/PublicOnlyRoute'
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminBookings from './pages/admin/AdminBookings'
import AdminOpenPlay from './pages/admin/AdminOpenPlay'
import PlayerHome from './pages/player/PlayerHome'
import PlayerCourts from './pages/player/PlayerCourts'
import RentCourt from './pages/player/RentCourt'
import MyRentals from './pages/player/MyRentals'
import OpenPlay from './pages/player/OpenPlay'
import PlayerCalendar from './pages/player/PlayerCalendar'
import PlayerDirections from './pages/player/PlayerDirections'
import ScanPermit from './pages/admin/ScanPermit'
import PermitCheck from './pages/admin/PermitCheck'
import LiveBoard from './pages/LiveBoard'
import SiteFooter from './components/SiteFooter'

export default function App() {
  return (
    <>
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <Register />
          </PublicOnlyRoute>
        }
      />
      <Route path="/auth/callback" element={<AuthCallback />} />

      <Route
        path="/superadmin"
        element={
          <ProtectedRoute allowedRoles={['superadmin']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
            <AdminBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/open-play"
        element={
          <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
            <AdminOpenPlay />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/scan"
        element={
          <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
            <ScanPermit />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/permit/:token"
        element={
          <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
            <PermitCheck />
          </ProtectedRoute>
        }
      />

      <Route
        path="/player"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <PlayerHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/courts"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <PlayerCourts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/rent/:courtId"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <RentCourt />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/rentals"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <MyRentals />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/open-play"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <OpenPlay />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/calendar"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <PlayerCalendar />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/directions"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <PlayerDirections />
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <AccountSettings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/board"
        element={
          <ProtectedRoute allowedRoles={['player', 'admin', 'superadmin']}>
            <LiveBoard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    <SiteFooter />
    </>
  )
}