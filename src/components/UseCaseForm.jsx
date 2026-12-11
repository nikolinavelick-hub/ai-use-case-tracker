// The form for creating OR editing a use case.
//
// Props:
//   initialValues - { title, problem, ai_tool, department_id, hours_saved_per_week }
//   departments   - [{ id, name }] for the department dropdown
//   submitLabel   - text on the save button ("Add use case", "Save changes")
//   onSubmit(values) - async; returns an error message (string) or null
//   onCancel      - optional; shows a Cancel button when given
//
// This form only ever sends the five fields the author may change.
// status and manager_comment are NOT part of it: the database sets
// status to 'Idea' on insert and only managers may change them.
import { useState } from 'react'

export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export default function UseCaseForm({ initialValues, departments, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initialValues.title ?? '')
  const [problem, setProblem] = useState(initialValues.problem ?? '')
  const [aiTool, setAiTool] = useState(initialValues.ai_tool ?? '')
  const [departmentId, setDepartmentId] = useState(initialValues.department_id ?? '')
  const [hours, setHours] = useState(
    initialValues.hours_saved_per_week != null ? String(initialValues.hours_saved_per_week) : ''
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    // 1. Check the form in the browser (the database checks again).
    const hoursNumber = Number(hours)
    if (!title.trim()) return setError('Please enter a title.')
    if (!problem.trim()) return setError('Please describe the problem it solves.')
    if (!aiTool) return setError('Please choose an AI tool.')
    if (!departmentId) return setError('Please choose a department.')
    if (hours.trim() === '' || Number.isNaN(hoursNumber) || hoursNumber < 0) {
      return setError('Hours saved per week must be a number, 0 or more.')
    }

    // 2. Hand the clean values to the page, which talks to Supabase.
    setSaving(true)
    const errorMessage = await onSubmit({
      title: title.trim(),
      problem: problem.trim(),
      ai_tool: aiTool,
      department_id: departmentId,
      hours_saved_per_week: hoursNumber,
    })
    setSaving(false)

    if (errorMessage) setError(errorMessage)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Title</span>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="input"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">Problem it solves</span>
        <textarea
          required
          rows={3}
          value={problem}
          onChange={(e) => setProblem(e.target.value)}
          className="input"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">AI tool used</span>
          <select required value={aiTool} onChange={(e) => setAiTool(e.target.value)} className="input">
            <option value="">Choose a tool</option>
            {AI_TOOLS.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Department</span>
          <select
            required
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="input"
          >
            <option value="">Choose a department</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Hours saved per week</span>
          <input
            type="number"
            required
            min="0"
            step="any"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="input"
          />
        </label>
      </div>

      {error && <p className="error-box">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
