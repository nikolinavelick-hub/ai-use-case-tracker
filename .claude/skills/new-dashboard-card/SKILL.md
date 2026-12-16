---
name: new-dashboard-card
description: Adds a new number card or small table to the manager dashboard (/dashboard) following this project's conventions; use it whenever the user asks to show a new figure, count or breakdown on the dashboard.
---

# Add a dashboard card

Follow these steps every time. Keep the code plain and readable (the owner is a beginner).

## 1. Where things live

- **Page:** `src/pages/DashboardPage.jsx`, the `/dashboard` route, wrapped in `ManagerRoute` in `src/App.jsx` (managers only).
- **Card component:** `src/components/DashboardCard.jsx`, a reusable box with a `label`, a `value` (or `children` for a small table) and a `hint` (the explanation line).
- If either is missing or still a placeholder, create it first, then add the card.

## 2. Data

- The page loads use cases with **one** Supabase query, including department names, for example:
  ```js
  supabase
    .from('use_cases')
    .select('id, ai_tool, status, hours_saved_per_week, department:departments(name)')
  ```
- If the query already exists, reuse it: add a column to the `select` only if the new card needs it.
- Compute each number in plain JavaScript from that data (`filter`, `reduce`, a simple loop). One small helper function per card is fine.
- Add a new query only if the data truly cannot come from this one.
- Show a loading message while loading and use `.error-box` if the query fails.

## 3. Rules

- **Total hours saved** counts **only** use cases with status `'In use'`.
- Use the exact values from CLAUDE.md, never invented ones:
  - Status: `Idea`, `Testing`, `In use`, `Rejected`
  - AI tool: `ChatGPT`, `Claude`, `Copilot`, `Gemini`, `Other`
  - Department: `Sales`, `Marketing`, `Finance`, `HR`, `IT` (read the names from the joined `department.name`)
- `hours_saved_per_week` is numeric: convert with `Number(...)` before adding.
- Never change security (RLS, triggers) for a card. If a card seems to need it, stop and ask (CLAUDE.md rule 7).

## 4. Display

- A number card, or a simple table for breakdowns. No chart library.
- Use the same Tailwind look as the other cards, e.g. `rounded-lg border border-slate-200 bg-white p-4 shadow-sm`, label in `text-sm text-slate-500`, number in `text-3xl font-bold text-slate-800`.
- Every card has: a clear **label**, the **number** (or table), and a **small explanation** under it (e.g. "Only use cases with status In use").
- Sensible **empty state**: show `0` for numbers, and a line like "No use cases yet" instead of an empty table.
- Round hours to at most 2 decimals with `Math.round(x * 100) / 100` and show the plain number (no `toFixed`), so 8.75 stays 8.75 and 19.5 shows without a trailing zero.

## 5. Verify

After adding the card, show the user a SQL query to run in the Supabase SQL Editor that calculates the same number, so they can compare it with the card. Example for total hours saved:

```sql
select coalesce(sum(hours_saved_per_week), 0) as total_hours_saved
from use_cases
where status = 'In use';
```

For a breakdown, use `group by` and `join departments d on d.id = use_cases.department_id` when department names are needed.

## 6. Finish

1. Run `npm run build` and fix any errors.
2. Commit with a message like `Add dashboard card: <name>`.
3. If the structure changed (new component, page or file), update CLAUDE.md in the same commit.
4. Tell the user what was added and show the SQL check query from step 5.
