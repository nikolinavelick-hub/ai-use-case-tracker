// Wraps /login and /signup: pages for logged-out visitors only.
// Already logged in -> go to /my-use-cases.
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function GuestRoute() {
  const { user } = useAuth()
  if (user) return <Navigate to="/my-use-cases" replace />
  return <Outlet />
}
