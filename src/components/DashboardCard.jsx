// One box on the manager dashboard.
// - label:    the title at the top, e.g. "Total hours saved per week"
// - value:    a big number (leave it out and pass children for a small table)
// - hint:     a short explanation shown under the number
// - children: optional content, e.g. a small table
export default function DashboardCard({ label, value, hint, children }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>

      {value !== undefined && (
        <p className="mt-1 text-3xl font-bold text-slate-800">{value}</p>
      )}

      {children && <div className="mt-2">{children}</div>}

      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
