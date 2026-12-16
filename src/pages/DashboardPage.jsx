// /dashboard: managers see summary numbers about all use cases.
// The page loads the use cases ONCE, and each card calculates its own
// number from that list in plain JavaScript.
// Only managers can open this page (ManagerRoute), and RLS lets only
// managers read everyone's use cases.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import DashboardCard from '../components/DashboardCard'
import StatusBadge from '../components/StatusBadge'

// The four statuses, in the order we show them (from CLAUDE.md).
const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// The five departments (from CLAUDE.md). Keep in sync with the departments table.
const DEPARTMENTS = ['Sales', 'Marketing', 'Finance', 'HR', 'IT']

// The five AI tools (from CLAUDE.md), the same list as the use case form.
const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

// The columns every card needs. Add a column here only if a new card needs it.
const DASHBOARD_COLUMNS =
  'id, ai_tool, status, hours_saved_per_week, department:departments(name)'

// Total hours saved per week: ONLY use cases with status 'In use' count.
function totalHoursSaved(useCases) {
  let total = 0
  for (const uc of useCases) {
    if (uc.status === 'In use') {
      total += Number(uc.hours_saved_per_week) // numeric can arrive as text
    }
  }
  return Math.round(total * 100) / 100 // at most 2 decimals
}

// Number of use cases per status. Every status starts at 0,
// so all four are always shown, even when there are none.
function countPerStatus(useCases) {
  const counts = {}
  for (const status of STATUSES) {
    counts[status] = 0
  }
  for (const uc of useCases) {
    if (counts[uc.status] !== undefined) {
      counts[uc.status] += 1
    }
  }
  return counts
}

// Hours saved per week for each department: one total for 'In use' only,
// and one for all use cases. Every department starts at 0, so all five show.
// Returns rows sorted by 'In use' hours, highest first.
function hoursPerDepartment(useCases) {
  const rows = DEPARTMENTS.map((name) => ({ name, inUse: 0, all: 0 }))

  for (const uc of useCases) {
    const row = rows.find((r) => r.name === uc.department?.name)
    if (!row) continue // unknown or missing department

    const hours = Number(uc.hours_saved_per_week)
    row.all += hours
    if (uc.status === 'In use') {
      row.inUse += hours
    }
  }

  for (const row of rows) {
    row.inUse = Math.round(row.inUse * 100) / 100 // at most 2 decimals
    row.all = Math.round(row.all * 100) / 100
  }

  // Highest 'In use' first. Ties keep the order of DEPARTMENTS.
  return rows.sort((a, b) => b.inUse - a.inUse)
}

// For each AI tool: how many use cases use it (all statuses), and the
// hours saved per week by its 'In use' use cases only.
// Every tool starts at 0, so all five show. Most used first.
function aiToolStats(useCases) {
  const rows = AI_TOOLS.map((name) => ({ name, count: 0, inUseHours: 0 }))

  for (const uc of useCases) {
    const row = rows.find((r) => r.name === uc.ai_tool)
    if (!row) continue // unknown tool

    row.count += 1
    if (uc.status === 'In use') {
      row.inUseHours += Number(uc.hours_saved_per_week)
    }
  }

  for (const row of rows) {
    row.inUseHours = Math.round(row.inUseHours * 100) / 100 // at most 2 decimals
  }

  // Most use cases first. Ties keep the order of AI_TOOLS.
  return rows.sort((a, b) => b.count - a.count)
}

export default function DashboardPage() {
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Load all use cases once, when the page opens.
  useEffect(() => {
    async function loadData() {
      const { data, error } = await supabase
        .from('use_cases')
        .select(DASHBOARD_COLUMNS)

      if (error) {
        setLoadError(error.message)
      } else {
        setUseCases(data)
      }
      setLoading(false)
    }
    loadData()
  }, [])

  // ---- What the page shows ----
  if (loading) {
    return <p className="text-slate-500">Loading dashboard...</p>
  }

  if (loadError) {
    return <p className="error-box">Could not load the dashboard: {loadError}</p>
  }

  const statusCounts = countPerStatus(useCases)
  const departmentRows = hoursPerDepartment(useCases)
  const toolRows = aiToolStats(useCases)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          label="Total hours saved per week"
          value={totalHoursSaved(useCases)}
          hint="Only use cases with status In use are counted."
        />

        <DashboardCard
          label="Use cases per status"
          hint={`${useCases.length} ${useCases.length === 1 ? 'use case' : 'use cases'} in total, all statuses.`}
        >
          <div className="grid grid-cols-2 gap-3">
            {STATUSES.map((status) => (
              <div key={status}>
                <StatusBadge status={status} />
                <p className="mt-1 text-2xl font-bold text-slate-800">
                  {statusCounts[status]}
                </p>
              </div>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard
          label="Hours saved per week by department"
          hint="In use counts only use cases with status In use. All use cases counts every status, including ideas and rejected ones."
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-1 font-medium">Department</th>
                <th className="py-1 text-right font-medium">In use</th>
                <th className="py-1 text-right font-medium">All use cases</th>
              </tr>
            </thead>
            <tbody>
              {departmentRows.map((row) => (
                <tr key={row.name} className="border-b border-slate-100 last:border-0">
                  <td className="py-1 text-slate-800">{row.name}</td>
                  <td className="py-1 text-right font-semibold text-slate-800">{row.inUse}</td>
                  <td className="py-1 text-right text-slate-600">{row.all}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DashboardCard>

        <DashboardCard
          label="Most used AI tools"
          hint="Use cases counts every status. Hours saved counts only use cases with status In use."
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-1 font-medium">AI tool</th>
                <th className="py-1 text-right font-medium">Use cases</th>
                <th className="py-1 text-right font-medium">Hours saved</th>
              </tr>
            </thead>
            <tbody>
              {toolRows.map((row) => (
                <tr key={row.name} className="border-b border-slate-100 last:border-0">
                  <td className="py-1 text-slate-800">{row.name}</td>
                  <td className="py-1 text-right font-semibold text-slate-800">{row.count}</td>
                  <td className="py-1 text-right text-slate-600">{row.inUseHours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DashboardCard>
      </div>
    </div>
  )
}
