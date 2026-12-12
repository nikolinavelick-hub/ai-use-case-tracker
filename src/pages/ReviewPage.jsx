// /review: managers see ALL use cases from all employees, filter them,
// and change each one's status and manager comment.
// The database (RLS + the use_cases_guard trigger) is what really makes sure
// only managers can do this; this page is just the screen for it.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import ReviewCard from '../components/ReviewCard'

const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// The columns we load. "author:profiles(full_name)" fetches the author's
// name through user_id; "department:departments(name)" the department name.
const USE_CASE_COLUMNS =
  'id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, author:profiles(full_name), department:departments(name)'

export default function ReviewPage() {
  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Filters: 'All' means "don't filter on this".
  const [statusFilter, setStatusFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All') // a department id or 'All'

  // Load departments and all use cases when the page opens.
  useEffect(() => {
    async function loadData() {
      const [deptResult, useCaseResult] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase
          .from('use_cases')
          .select(USE_CASE_COLUMNS)
          .order('created_at', { ascending: false }), // newest first
      ])

      if (deptResult.error || useCaseResult.error) {
        setLoadError((deptResult.error || useCaseResult.error).message)
      } else {
        setDepartments(deptResult.data)
        setUseCases(useCaseResult.data)
      }
      setLoading(false)
    }
    loadData()
  }, [])

  // Save one use case. Sends ONLY status and manager_comment.
  // Returns an error message for the card to show, or null on success.
  async function handleSave(id, { status, manager_comment }) {
    const { data, error } = await supabase
      .from('use_cases')
      .update({ status, manager_comment })
      .eq('id', id)
      .select(USE_CASE_COLUMNS)
      .single()

    if (error) return error.message

    setUseCases((current) => current.map((uc) => (uc.id === id ? data : uc)))
    return null
  }

  // Apply both filters (they combine).
  const filtered = useCases.filter(
    (uc) =>
      (statusFilter === 'All' || uc.status === statusFilter) &&
      (departmentFilter === 'All' || uc.department_id === departmentFilter),
  )

  // ---- What the page shows ----
  if (loading) {
    return <p className="text-slate-500">Loading use cases...</p>
  }

  if (loadError) {
    return <p className="error-box">Could not load use cases: {loadError}</p>
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Review use cases</h1>

      {/* ---- Filters ---- */}
      <div className="flex flex-wrap items-end gap-4 rounded-lg bg-white p-4 shadow">
        <label className="block text-sm font-medium text-slate-700">
          Status
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input"
          >
            <option value="All">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Department
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="input"
          >
            <option value="All">All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <p className="pb-2 text-sm text-slate-600">
          {filtered.length} of {useCases.length} use case{useCases.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* ---- List ---- */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-slate-300 p-10 text-center">
          <p className="text-lg font-medium text-slate-700">No use cases match</p>
          <p className="mt-1 text-slate-500">
            {useCases.length === 0
              ? 'Nobody has logged a use case yet.'
              : 'Try another status or department, or set both filters back to "All".'}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map((uc) => (
            <ReviewCard key={uc.id} useCase={uc} onSave={handleSave} />
          ))}
        </ul>
      )}
    </div>
  )
}
