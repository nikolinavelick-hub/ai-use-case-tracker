-- =====================================================================
-- 001_initial_schema.sql
-- AI Use-Case Tracker: tables, triggers, Row Level Security, seed data.
--
-- How to run: paste the whole file into the Supabase SQL Editor and
-- click Run. Run it ONCE on an empty project.
--
-- Everything is inside one transaction (begin ... commit). If any line
-- fails, NOTHING is saved, so you can fix the problem and run it again.
-- =====================================================================

begin;


-- =====================================================================
-- 1. TABLES
-- =====================================================================

-- Departments: a simple list of names (Sales, Marketing, ...).
create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique              -- unique: no duplicate names
);

-- Profiles: one row per user, linked to Supabase's login table
-- (auth.users). If the login is deleted, the profile is deleted too.
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null,
  department_id uuid references public.departments (id),
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

-- Use cases: what employees log.
-- user_id defaults to the logged-in user, and if a profile is deleted,
-- all of that person's use cases are deleted with it.
create table public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid()
                       references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null
                       check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0
                       check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- Indexes: make "my use cases" and the manager's filters fast.
create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_status_idx        on public.use_cases (status);
create index use_cases_department_id_idx on public.use_cases (department_id);


-- =====================================================================
-- 2. HELPER FUNCTION: is_manager()
-- Returns true if the logged-in user has role 'manager'.
--
-- SECURITY DEFINER = runs with the rights of its owner, so it can read
-- profiles without going through RLS. Without this, the profiles policy
-- "managers can read all profiles" would have to read profiles to check
-- the role, which would trigger itself again and again (infinite loop).
--
-- set search_path = '' locks the function so it only uses the fully
-- named objects we wrote (public.profiles, auth.uid), never look-alikes.
-- =====================================================================

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

-- Only logged-in users may call it; visitors (anon) may not.
revoke execute on function public.is_manager() from public, anon;
grant  execute on function public.is_manager() to authenticated;


-- =====================================================================
-- 3. SIGN-UP TRIGGER: create a profile for every new user
--
-- The sign-up form sends extra data, read here as:
--   full_name  -> profiles.full_name (falls back to the email)
--   department -> a department NAME, e.g. 'Sales'. We look up its id.
--                 An unknown or missing name is saved as null.
--
-- The role is ALWAYS 'employee'. We never read a role from the sign-up
-- data, so sending role: 'manager' from the browser does nothing.
-- =====================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer          -- new users may not insert into profiles themselves
set search_path = ''
as $$
declare
  dept_id uuid;
begin
  -- Find the department id by name (stays null if not found).
  select d.id into dept_id
  from public.departments d
  where d.name = new.raw_user_meta_data ->> 'department';

  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), new.email, 'New user'),
    dept_id,
    'employee'            -- hard-coded on purpose
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =====================================================================
-- 4. USE-CASE GUARD TRIGGER
-- RLS decides WHICH ROWS you may change. This trigger decides WHICH
-- COLUMNS you may change. It runs before every insert and update.
--
-- INSERT: status is forced to 'Idea', manager_comment to null, and the
--         dates to now(), whatever the browser sent.
-- UPDATE: updated_at is ALWAYS set to now(). Then:
--   - nobody may change user_id or created_at
--   - employees may not change status or manager_comment
--   - managers, on someone else's use case, may change ONLY status
--     and manager_comment
--
-- When there is no logged-in user (auth.uid() is null), for example you
-- running sample data in the SQL Editor, the checks are skipped. That
-- is safe: anonymous visitors have no insert/update policies, so RLS
-- stops them before this trigger ever runs.
-- =====================================================================

create or replace function public.use_cases_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- ---------- INSERT ----------
  if tg_op = 'INSERT' then
    if auth.uid() is null then
      return new;                      -- SQL Editor / admin: keep values as given
    end if;

    new.status          := 'Idea';
    new.manager_comment := null;
    new.created_at      := now();
    new.updated_at      := now();
    return new;
  end if;

  -- ---------- UPDATE ----------
  new.updated_at := now();             -- always, even for the SQL Editor

  if auth.uid() is null then
    return new;                        -- SQL Editor / admin: skip the checks
  end if;

  -- Nobody may move a use case to another author or change its creation date.
  if new.user_id is distinct from old.user_id
     or new.created_at is distinct from old.created_at then
    raise exception 'You cannot change the author or creation date of a use case.';
  end if;

  if not public.is_manager() then
    -- Employees: status and manager comment are read-only.
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only managers can change the status or the manager comment.';
    end if;

  elsif old.user_id <> auth.uid() then
    -- Managers on someone else's use case: only status and comment.
    if new.title                is distinct from old.title
       or new.problem              is distinct from old.problem
       or new.ai_tool              is distinct from old.ai_tool
       or new.department_id        is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'Managers can only change the status and comment on other people''s use cases.';
    end if;
  end if;

  return new;
end;
$$;

create trigger use_cases_guard
  before insert or update on public.use_cases
  for each row execute function public.use_cases_guard();


-- =====================================================================
-- 5. ROW LEVEL SECURITY
-- With RLS on, NOTHING is allowed unless a policy below allows it.
-- "(select ...)" around the functions lets Postgres compute them once
-- per query instead of once per row.
-- =====================================================================

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- ---------- departments ----------
-- Any logged-in user can read the list. Nobody can change it from the
-- app (you manage departments in the Supabase dashboard).
create policy "Logged-in users can read departments"
  on public.departments for select
  to authenticated
  using (true);

-- ---------- profiles ----------
-- Read your own profile; managers read all (to show author names).
-- No insert policy: only the sign-up trigger creates profiles.
-- No update policy: nobody can change their role (or anything else)
--   from the app. Roles are changed by hand in the dashboard.
-- No delete policy: profiles go away when the login is deleted.
create policy "Users read own profile, managers read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

-- ---------- use_cases ----------
-- Read: your own use cases; managers read all.
create policy "Users read own use cases, managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

-- Insert: only as yourself (you cannot create one "as" someone else).
create policy "Users create their own use cases"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- Update: your own rows, or any row if you are a manager.
-- The guard trigger (section 4) decides which columns may change.
create policy "Users update own use cases, managers update all"
  on public.use_cases for update
  to authenticated
  using      (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

-- Delete: only your own use cases (managers too).
create policy "Users delete their own use cases"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));


-- =====================================================================
-- 6. SEED DATA: departments
-- These names must match the fixed list in the sign-up form.
-- =====================================================================

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;


commit;
