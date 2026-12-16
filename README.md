# AI Use-Case Tracker

A small web app for the AI Implementers Academy. Employees log how they use AI at work: a title, the problem it solves, the AI tool, their department and the hours saved per week. A manager reviews every entry, sets its status (Idea, Testing, In use, Rejected), adds a comment, and sees a dashboard of hours saved by tool and by department.

**Live app:** https://ai-use-case-tracker-nikolina.netlify.app

## Demo manager login

| Email | Password |
|-------|----------|
| manager@example.com | Manager123! |

The same details are shown on the login page.

## Stack

- **Frontend:** Vite + React, Tailwind CSS v4, React Router
- **Backend:** Supabase (auth + Postgres database)
- **Hosting:** Netlify, auto-deploys from `main`

## How security works

All security lives in the database, not in the browser. Row Level Security (RLS) policies decide which rows each user can read and change: employees only see and edit their own use cases, managers can see all of them. A database trigger decides which columns may change: new use cases always start as `Idea`, employees can never change the status or manager comment, and managers can only change the status and comment on other people's entries. Every new account gets the role `employee`; the `manager` role is set by hand in the Supabase dashboard, never from the app.

## Run it locally

1. Copy `.env.example` to `.env` and fill in your Supabase project URL and anon/publishable key.
2. Install the dependencies:
   ```bash
   npm install
   ```
3. Start the dev server (opens at http://localhost:5173):
   ```bash
   npm run dev
   ```

## Where things live

- **Database migrations:** `supabase/migrations/`, run by hand in the Supabase SQL Editor
  - `001_initial_schema.sql`: tables, triggers, RLS policies, departments
  - `002_sample_data.sql`: sample use cases for the demo
- **Custom Claude Code skill:** `.claude/skills/new-dashboard-card/`, a recipe for adding a new card to the manager dashboard
- **Project guide for Claude Code:** `CLAUDE.md`
