// One use case on the manager's Review page.
// Top part: the use case details (read-only).
// Bottom part: the manager's status dropdown, comment box and Save button.
import { useState } from 'react'
import StatusBadge from './StatusBadge'

const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// Problems longer than this are shortened, with a "Show more" button.
const SHORT_PROBLEM_LENGTH = 200

export default function ReviewCard({ useCase, onSave }) {
  // The manager's edits, kept here until they click Save.
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [expanded, setExpanded] = useState(false)

  // Only enable Save when something actually changed.
  const hasChanges =
    status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave() {
    setSaving(true)
    setError('')
    setSuccess('')

    // onSave returns an error message, or null when it worked.
    const errorMessage = await onSave(useCase.id, {
      status,
      manager_comment: comment.trim() === '' ? null : comment.trim(),
    })

    if (errorMessage) {
      setError(errorMessage)
    } else {
      setComment(comment.trim())
      setSuccess('Saved.')
    }
    setSaving(false)
  }

  const problem = useCase.problem ?? ''
  const isLong = problem.length > SHORT_PROBLEM_LENGTH
  const shownProblem =
    isLong && !expanded ? problem.slice(0, SHORT_PROBLEM_LENGTH).trimEnd() + '…' : problem

  return (
    <li className="rounded-lg bg-white p-6 shadow">
      {/* ---- Details ---- */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">{useCase.title}</h2>
          <p className="text-sm text-slate-500">
            by {useCase.author?.full_name ?? 'Unknown'} ·{' '}
            {new Date(useCase.created_at).toLocaleDateString()}
          </p>
        </div>
        <StatusBadge status={useCase.status} />
      </div>

      <p className="mt-3 whitespace-pre-line text-slate-700">{shownProblem}</p>
      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-1 text-sm font-medium text-indigo-600 hover:underline"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}

      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
        <div>
          <dt className="inline font-medium">AI tool: </dt>
          <dd className="inline">{useCase.ai_tool}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Department: </dt>
          <dd className="inline">{useCase.department?.name ?? '-'}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Hours saved per week: </dt>
          <dd className="inline">{useCase.hours_saved_per_week}</dd>
        </div>
      </dl>

      {/* ---- Manager review ---- */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <label className="block text-sm font-medium text-slate-700">
            Status
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Manager comment
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              maxLength={500}
              placeholder="Optional short comment for the employee"
              className="input"
            />
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button onClick={handleSave} disabled={saving || !hasChanges} className="btn-primary">
            {saving ? 'Saving...' : 'Save'}
          </button>
          {success && !hasChanges && (
            <span className="text-sm font-medium text-green-700">{success}</span>
          )}
        </div>
        {error && <p className="error-box mt-3">Could not save: {error}</p>}
      </div>
    </li>
  )
}
