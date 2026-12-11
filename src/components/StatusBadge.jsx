// A small coloured label for a use case's status.
// Used on "My use cases" (and can be reused on the review page).
const COLOURS = {
  Idea: 'bg-slate-100 text-slate-700',
  Testing: 'bg-amber-100 text-amber-800',
  'In use': 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-700',
}

export default function StatusBadge({ status }) {
  const colour = COLOURS[status] ?? 'bg-slate-100 text-slate-700'
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${colour}`}>
      {status}
    </span>
  )
}
