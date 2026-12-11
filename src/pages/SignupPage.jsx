// /signup: create an account.
// The full name and department are sent as user metadata. The database
// trigger `handle_new_user` reads them and creates the `profiles` row
// (always with role 'employee').
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

// Fixed list: logged-out visitors are not allowed to read the departments
// table, so we can't load it from the database here. These names must
// match the `name` column in `departments` exactly.
const DEPARTMENTS = ['Sales', 'Marketing', 'Finance', 'HR', 'IT']

export default function SignupPage() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [department, setDepartment] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Exactly these keys: the database trigger reads them.
        data: { full_name: fullName.trim(), department },
      },
    })
    setSubmitting(false)

    if (error) {
      setError(error.message) // e.g. "User already registered"
      return
    }

    // Email confirmation is off, so we get a session straight away.
    if (!data.session) {
      setError('Account created, but you are not logged in. Is email confirmation turned on in Supabase?')
      return
    }
    navigate('/my-use-cases', { replace: true })
  }

  return (
    <div className="flex justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow">
        <h1 className="text-2xl font-bold text-slate-800">Create an account</h1>
        <p className="mt-1 text-sm text-slate-500">AI Use-Case Tracker</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Full name</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
            <span className="mt-1 block text-xs text-slate-500">At least 6 characters.</span>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Department</span>
            <select
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="input"
            >
              <option value="">Choose a department</option>
              {DEPARTMENTS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          {error && <p className="error-box">{error}</p>}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
