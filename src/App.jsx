// All the app's routes in one place.
// Route "guards" (GuestRoute, ProtectedRoute, ManagerRoute) wrap groups of
// pages and redirect when the user isn't allowed there.
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import GuestRoute from './components/GuestRoute'
import ProtectedRoute from './components/ProtectedRoute'
import ManagerRoute from './components/ManagerRoute'
import Layout from './components/Layout'
import Footer from './components/Footer'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import MyUseCasesPage from './pages/MyUseCasesPage'
import ReviewPage from './pages/ReviewPage'
import DashboardPage from './pages/DashboardPage'

// "/" sends logged-in users to their use cases, everyone else to /login.
function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? '/my-use-cases' : '/login'} replace />
}

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />

          {/* Only for logged-out visitors */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>

          {/* Only for logged-in users, shown inside the top-bar layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/my-use-cases" element={<MyUseCasesPage />} />

              {/* Only for managers */}
              <Route element={<ManagerRoute />}>
                <Route path="/review" element={<ReviewPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
              </Route>
            </Route>
          </Route>

          {/* Unknown address: start again from "/" */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      {/* The footer sits outside <Routes>, so it shows on every page */}
      <Footer />
    </div>
  )
}

export default App
