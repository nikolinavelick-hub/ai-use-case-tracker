// Top bar + page content for logged-in pages.
// Review and Dashboard links appear only for managers.
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Style for a nav link; the link of the current page is highlighted.
function linkClass({ isActive }) {
  return isActive
    ? 'rounded-md bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700'
    : 'rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100'
}

export default function Layout() {
  const { profile, isManager, signOut } = useAuth()

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <span className="font-bold text-slate-800">AI Use-Case Tracker</span>

          <nav className="flex gap-1">
            <NavLink to="/my-use-cases" className={linkClass}>
              My use cases
            </NavLink>
            {isManager && (
              <>
                <NavLink to="/review" className={linkClass}>
                  Review
                </NavLink>
                <NavLink to="/dashboard" className={linkClass}>
                  Dashboard
                </NavLink>
              </>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="text-right text-sm leading-tight">
              <div className="font-medium text-slate-800">{profile?.full_name}</div>
              <div className="text-slate-500 capitalize">{profile?.role}</div>
            </div>
            <button
              onClick={signOut}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </>
  )
}
