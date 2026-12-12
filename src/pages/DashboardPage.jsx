// /dashboard: managers see summary numbers about all use cases.
// The page loads the use cases ONCE, and each card calculates its own
// number from that list in plain JavaScript.
// Only managers can open this page (ManagerRoute), and RLS lets only
// managers read everyone's use cases.
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import DashboardCard from '../components/DashboardCard'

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
  return Math.round(total * 10) / 10 // at most 1 decimal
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          label="Total hours saved per week"
          value={totalHoursSaved(useCases)}
          hint="Only use cases with status In use are counted."
        />
      </div>
    </div>
  )
}
