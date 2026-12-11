// Wraps manager-only pages (inside ProtectedRoute, so the user is logged in).
// Not a manager -> go to /my-use-cases.
// Note: this only hides pages. The real protection is RLS in the database.
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ManagerRoute() {
  const { isManager } = useAuth()
  if (!isManager) return <Navigate to="/my-use-cases" replace />
  return <Outlet />
}
