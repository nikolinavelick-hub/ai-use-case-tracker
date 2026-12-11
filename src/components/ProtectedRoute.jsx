// Wraps pages that need a logged-in user.
// Not logged in -> go to /login. Logged in -> show the page (<Outlet />).
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
