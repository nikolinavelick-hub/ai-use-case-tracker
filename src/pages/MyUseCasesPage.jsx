// /my-use-cases: the logged-in user's own use cases.
// The user can add new ones, edit them, and delete them.
// Status and manager comment are shown but never changed here
// (the database blocks employees from changing them anyway).
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import UseCaseForm from '../components/UseCaseForm'
import StatusBadge from '../components/StatusBadge'

// The columns we load for each use case. "department:departments(name)"
// also fetches the department's name through the department_id link.
const USE_CASE_COLUMNS =
  'id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, department:departments(name)'

export default function MyUseCasesPage() {
  const { user, profile } = useAuth()

  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [listError, setListError] = useState('') // errors from deleting

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingId, setEditingId] = useState(null) // id of the use case being edited

  // Load the departments and this user's use cases when the page opens.
  useEffect(() => {
    async function loadData() {
      const [deptResult, useCaseResult] = await Promise.all([
        supabase.from('departments').select('id, name').order('name'),
        supabase
          .from('use_cases')
          .select(USE_CASE_COLUMNS)
          // Only MY use cases. Managers are allowed to read everyone's,
          // so this filter is needed even though RLS exists.
          .eq('user_id', user.id)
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
  }, [user.id])

  // ---- Create ----
  // Returns an error message for the form to show, or null on success.
  async function handleCreate(values) {
    const { data, error } = await supabase
      .from('use_cases')
      // Only the form fields plus the author. No status, manager_comment
      // or created_at: the database fills those in (status = 'Idea').
      .insert({ ...values, user_id: user.id })
      .select(USE_CASE_COLUMNS)
      .single()

    if (error) return error.message

    setUseCases((current) => [data, ...current]) // new item at the top
    setShowCreateForm(false)
    return null
  }

  // ---- Edit ----
  async function handleUpdate(id, values) {
    const { data, error } = await supabase
      .from('use_cases')
      // `values` holds only title, problem, ai_tool, department_id and
      // hours_saved_per_week. Status and comment are never sent.
      .update(values)
      .eq('id', id)
      .select(USE_CASE_COLUMNS)
      .single()

    if (error) return error.message

    setUseCases((current) => current.map((uc) => (uc.id === id ? data : uc)))
    setEditingId(null)
    return null
  }

  // ---- Delete ----
  async function handleDelete(useCase) {
    const ok = window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)
    if (!ok) return

    setListError('')
    const { data, error } = await supabase
      .from('use_cases')
      .delete()
      .eq('id', useCase.id)
      .select('id') // returns the deleted rows, so we can check it worked

    if (error) {
      setListError(error.message)
      return
    }
    if (data.length === 0) {
      setListError('This use case could not be deleted.')
      return
    }
    setUseCases((current) => current.filter((uc) => uc.id !== useCase.id))
  }

  // ---- What the page shows ----
  if (loading) {
    return <p className="text-slate-500">Loading your use cases...</p>
  }

  if (loadError) {
    return <p className="error-box">Could not load your use cases: {loadError}</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">My use cases</h1>
        {!showCreateForm && (
          <button onClick={() => setShowCreateForm(true)} className="btn-primary">
            + New use case
          </button>
        )}
      </div>

      {showCreateForm && (
        <div className="rounded-lg bg-white p-6 shadow">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">New use case</h2>
          <UseCaseForm
            // Preselect the user's own department, if their profile has one.
            initialValues={{ department_id: profile?.department_id ?? '' }}
            departments={departments}
            submitLabel="Add use case"
            onSubmit={handleCreate}
            onCancel={() => setShowCreateForm(false)}
          />
        </div>
      )}

      {listError && <p className="error-box">{listError}</p>}

      {useCases.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-slate-300 p-10 text-center">
          <p className="text-lg font-medium text-slate-700">No use cases yet</p>
          <p className="mt-1 text-slate-500">
            How has AI helped you at work? Click "New use case" to log your first one.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {useCases.map((uc) => (
            <li key={uc.id} className="rounded-lg bg-white p-6 shadow">
              {editingId === uc.id ? (
                // Edit mode: status and comment read-only, then the form.
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    Status: <StatusBadge status={uc.status} />
                    <span className="text-xs text-slate-400">(only a manager can change this)</span>
                  </div>
                  {uc.manager_comment && <ManagerComment text={uc.manager_comment} />}
                  <UseCaseForm
                    initialValues={uc}
                    departments={departments}
                    submitLabel="Save changes"
                    onSubmit={(values) => handleUpdate(uc.id, values)}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              ) : (
                // View mode
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-800">{uc.title}</h2>
                    <StatusBadge status={uc.status} />
                  </div>
                  <p className="mt-2 whitespace-pre-line text-slate-700">{uc.problem}</p>

                  <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                    <div>
                      <dt className="inline font-medium">AI tool: </dt>
                      <dd className="inline">{uc.ai_tool}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium">Department: </dt>
                      <dd className="inline">{uc.department?.name ?? '-'}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium">Hours saved per week: </dt>
                      <dd className="inline">{uc.hours_saved_per_week}</dd>
                    </div>
                  </dl>

                  {uc.manager_comment && <ManagerComment text={uc.manager_comment} />}

                  <div className="mt-4 flex gap-4 text-sm">
                    <button
                      onClick={() => setEditingId(uc.id)}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(uc)}
                      className="font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// The manager's comment, shown in a light box.
function ManagerComment({ text }) {
  return (
    <div className="mt-4 rounded-md border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm">
      <p className="font-medium text-indigo-800">Manager comment</p>
      <p className="mt-1 whitespace-pre-line text-indigo-900">{text}</p>
    </div>
  )
}
