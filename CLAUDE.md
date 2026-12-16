# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project summary

**AI Use-Case Tracker** for the AI Implementers Academy.

Employees log how they use AI at work: a title, the problem it solves, the AI tool, their department, and the hours saved per week. A manager reviews all entries, changes their status, adds a comment, and sees a dashboard of hours saved by tool and by department.

### Roles

| Role | Who | What they can do |
|------|-----|------------------|
| `employee` | Default for every new sign-up | Sign up, log in, create use cases. See, edit and delete **only their own** use cases. See the status and manager comment on their own use cases, but **never change them**. |
| `manager` | Set **by hand** in the Supabase dashboard (never chosen by the user, never set from the app) | Everything an employee can do, plus: see **all** use cases with the author's name, filter by status and department, change status, add/edit the manager comment, and see the dashboard. |

## Stack

- **Frontend:** Vite + React (JavaScript), Tailwind CSS v4 (via `@tailwindcss/vite`), `react-router-dom`
- **Backend:** Supabase for auth and the Postgres database, accessed with `@supabase/supabase-js`
- **Hosting:** Netlify, auto-deploys from the `main` branch. `public/_redirects` sends every path to `index.html` so client-side routes work.

## Folder structure

```
ai-use-case-tracker/
├── .claude/skills/          # Project-specific Claude Code skills
│   └── new-dashboard-card/  # Recipe for adding a card to /dashboard
├── public/
│   ├── _redirects           # Netlify SPA rule: /* /index.html 200
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── GuestRoute.jsx     # /login, /signup: logged-in users go to /my-use-cases
│   │   ├── ProtectedRoute.jsx # Logged-out users go to /login
│   │   ├── ManagerRoute.jsx   # Non-managers go to /my-use-cases
│   │   ├── Layout.jsx         # Top bar (links, name, role, Log out) for logged-in pages
│   │   ├── Footer.jsx         # GitHub link, shown on every page
│   │   ├── UseCaseForm.jsx    # Create/edit form for a use case (only the 5 author fields)
│   │   ├── StatusBadge.jsx    # Coloured badge for Idea / Testing / In use / Rejected
│   │   ├── ReviewCard.jsx     # One use case on /review: details + status/comment editor + Save
│   │   └── DashboardCard.jsx  # One box on /dashboard: label, number (or small table), hint
│   ├── context/
│   │   └── AuthContext.jsx    # useAuth(): user, profile, isManager, loading, signOut
│   ├── lib/
│   │   └── supabaseClient.js  # The single shared Supabase client
│   ├── pages/                 # One file per route (LoginPage, SignupPage, ...)
│   ├── App.jsx                # All routes
│   ├── main.jsx               # React entry point (BrowserRouter + AuthProvider)
│   └── index.css              # Tailwind import + small shared classes (.input, .btn-primary, .error-box)
├── supabase/
│   └── migrations/          # Numbered SQL files: schema, triggers, RLS
├── .env                     # Local secrets (NOT committed)
├── .env.example             # Variable names only (committed)
├── index.html
├── vite.config.js
└── package.json
```

## Database

Three tables, from the academy spec. Table and column names are fixed (see Rules).

The sign-up form must send user metadata with exactly these keys: `full_name` and `department` (the department NAME, e.g. `'Sales'`). The `handle_new_user` trigger reads them.

### departments

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid | Primary key |
| `name` | text | e.g. Sales, Marketing, Finance, HR, IT |

### profiles

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid | Primary key, references `auth.users` |
| `full_name` | text | Entered at sign-up |
| `department_id` | uuid | References `departments` |
| `role` | text | `'employee'` or `'manager'`, default `'employee'` |
| `created_at` | timestamptz | Default `now()` |

### use_cases

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid | Primary key |
| `user_id` | uuid | References `profiles` (the author) |
| `title` | text | Required |
| `problem` | text | Required |
| `ai_tool` | text | `ChatGPT`, `Claude`, `Copilot`, `Gemini` or `Other` |
| `department_id` | uuid | References `departments` |
| `hours_saved_per_week` | numeric | 0 or more |
| `status` | text | `Idea`, `Testing`, `In use` or `Rejected`, default `'Idea'` |
| `manager_comment` | text | Optional, written by the manager |
| `created_at` | timestamptz | Default `now()` |
| `updated_at` | timestamptz | Updated on every change |

## Migrations

- `001_initial_schema.sql` has been run on the Supabase project.
- `002_sample_data.sql` inserts 15 sample use cases (5 departments, all statuses and AI tools) for `test1@example.com`, `test2@example.com` and `manager@example.com`, looked up by email. Those users must exist first; if one is missing the whole insert fails. Run it once (running it again duplicates the rows).
- Never edit a migration that has already been run; make a new numbered file instead.

## Business rules

- New use cases always start with status `'Idea'`.
- Employees cannot change `status` or `manager_comment`, even on their own rows. RLS works per row, not per column, so this must be enforced with a trigger or database function.
- Users can never change their own `role`. New profiles always get role `'employee'`, whatever the sign-up data says.
- All logged-in users can read `departments`.
- Managers can read all `profiles` (to show author names) and all `use_cases`.
- **Dashboard:**
  - Total hours saved per week counts **only** use cases with status `'In use'`.
  - Also show: the number of use cases per status, hours saved per week by department, and the most used AI tools.
  - Number cards or simple tables are enough.

## Pages

| Route | Who | Purpose |
|-------|-----|---------|
| `/login` | Everyone | Log in |
| `/signup` | Everyone | Create an account |
| `/my-use-cases` | Logged-in users | Employee home: their own use cases |
| `/review` | Managers only | Review all use cases |
| `/dashboard` | Managers only | Dashboard |

- `/` redirects to `/my-use-cases` when logged in, otherwise to `/login`.
- Pages behind login redirect to `/login` when the user is not logged in.
- Logged-in users who open `/login` or `/signup` go to `/my-use-cases`; non-managers who open `/review` or `/dashboard` go to `/my-use-cases`.
- The sign-up department dropdown uses a fixed list (Sales, Marketing, Finance, HR, IT) because logged-out users cannot read `departments`. Keep it in sync with the table.
- A footer on every page links to https://github.com/nikolinavelick-hub/ai-use-case-tracker

## Commands (run locally)

```bash
npm install       # install dependencies (once, and after pulling new packages)
npm run dev       # start the dev server at http://localhost:5173
npm run build     # production build into dist/ (what Netlify runs)
```

First-time setup: copy `.env.example` to `.env` and fill in the Supabase URL and publishable key.

## Environment variables

| Variable | What it is |
|----------|------------|
| `VITE_SUPABASE_URL` | The Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | The Supabase anon/publishable key |

Set them in `.env` locally, and in the Netlify site settings for production.

## Setup notes

- The developer is on **Windows**.
- Migrations are run **by hand** in the Supabase SQL Editor, after they are written to `supabase/migrations/`.

## Submission requirements

- The login page shows the email and password of a demo manager account (done: a "Demo manager account" box on `/login` with `manager@example.com` / `Manager123!`).
- `README.md` describes the app, the live link (https://ai-use-case-tracker-nikolina.netlify.app), the demo login, security and local setup. Keep it in sync.
- At least 10 sample use cases across at least 3 departments.
- Supabase email confirmation is **off**; the Site URL is the Netlify URL.
- Planned branches: `feature/auth`, `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`.

## Rules (always follow)

1. **Security lives in the database** (Row Level Security + triggers), never only in the frontend. Hiding a button is not security.
2. **Only the anon/publishable key goes in the frontend.** The `service_role` / secret key must never appear in code, in the repo, or in Netlify.
3. **Never commit `.env`.**
4. **All schema, trigger and RLS SQL goes in `supabase/migrations/`** as numbered files (e.g. `001_create_tables.sql`, `002_rls_policies.sql`).
5. **One branch per feature** (`feature/...`), merged to `main` through a GitHub pull request. `main` must always be deployable.
6. **Commit often** with clear messages.
7. **Before writing any security-related SQL** (RLS policies, triggers, functions, grants, role logic), explain the options and **wait for approval**.
8. **Keep it simple and readable.** The owner is a beginner: prefer plain code over clever code, and briefly explain what you are doing.
9. **Do not rename these tables or columns.** New columns may be added only if I approve.
10. **Update CLAUDE.md whenever the project changes** (new pages, columns, skills or rules).
