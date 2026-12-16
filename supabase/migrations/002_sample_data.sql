-- =====================================================================
-- 002_sample_data.sql
-- AI Use-Case Tracker: sample use cases for the demo and for grading.
--
-- Before you run it, these three users must already exist (sign them up
-- in the app first):
--   test1@example.com, test2@example.com, manager@example.com
--
-- How to run: paste the whole file into the Supabase SQL Editor and
-- click Run. Run it ONCE (running it twice adds the rows twice).
--
-- How it works:
--   - Each row names its author by EMAIL and its department by NAME.
--     We look up the real ids with small sub-queries.
--   - If an email or department name is not found, the sub-query gives
--     null. user_id and department_id are NOT NULL, so the insert fails
--     and, thanks to begin/commit, NOTHING is saved.
--   - In the SQL Editor auth.uid() is null, so the guard trigger from
--     001 keeps the status and manager_comment exactly as written here.
-- =====================================================================

begin;

insert into public.use_cases
  (user_id, title, problem, ai_tool, department_id,
   hours_saved_per_week, status, manager_comment)
select
  (select u.id from auth.users u where u.email = v.email),
  v.title,
  v.problem,
  v.ai_tool,
  (select d.id from public.departments d where d.name = v.department),
  v.hours,
  v.status,
  v.manager_comment
from (values
  -- email, title, problem, AI tool, department, hours/week, status, manager comment

  ('test1@example.com', 'Drafting follow-up emails after sales calls',
   'Writing a personal follow-up after every client call took 15-20 minutes each.',
   'ChatGPT', 'Sales', 4.5::numeric, 'In use',
   'Great results. Please share your prompt template with the team.'),

  ('test1@example.com', 'Summarising long RFP documents',
   'Reading 60-page tenders to find requirements and deadlines was slow.',
   'Claude', 'Sales', 3, 'In use',
   'Approved. Always double-check the deadlines against the original.'),

  ('test1@example.com', 'Personalised cold outreach at scale',
   'Researching each prospect before writing to them takes too long.',
   'Gemini', 'Sales', 2, 'Idea', null),

  ('test1@example.com', 'Weekly marketing newsletter first draft',
   'The newsletter took most of a Friday afternoon to write.',
   'Claude', 'Marketing', 3.5, 'Testing',
   'Looks promising. Check the tone with the brand guide before sending.'),

  ('test1@example.com', 'Social media post variations',
   'We need 5-10 versions of each post for different channels.',
   'ChatGPT', 'Marketing', 2.5, 'In use', null),

  ('test2@example.com', 'Generating product images for ads',
   'Stock photos rarely fit our campaigns and custom shoots are expensive.',
   'Other', 'Marketing', 1, 'Rejected',
   'Licensing of AI images is unclear for us right now. Parked for later.'),

  ('test2@example.com', 'Excel formulas for the monthly report',
   'Building and fixing complex formulas took hours each month.',
   'Copilot', 'Finance', 2.5, 'In use',
   'Nice time saver. Keep a short list of the formulas you reuse.'),

  ('test2@example.com', 'Categorising expense descriptions',
   'Expense lines with vague descriptions had to be sorted by hand.',
   'ChatGPT', 'Finance', 1.5, 'Testing',
   'Do not paste names or card numbers. Use anonymised data only.'),

  ('test2@example.com', 'Explaining budget variances to managers',
   'Writing plain-language notes on why budgets changed is slow.',
   'Claude', 'Finance', 1.25, 'Idea', null),

  ('test2@example.com', 'Writing job descriptions',
   'Each new job ad started from a blank page.',
   'Gemini', 'HR', 2, 'In use',
   'Approved. HR must still review every ad for inclusive language.'),

  ('test2@example.com', 'Screening CVs automatically',
   'Hundreds of applications per role take days to read.',
   'Other', 'HR', 6, 'Rejected',
   'Too risky for fairness and privacy. Not allowed for now.'),

  ('manager@example.com', 'Onboarding FAQ assistant',
   'New hires ask the same questions in their first weeks.',
   'Copilot', 'HR', 1.5, 'Testing',
   'Testing with the next group of new hires in January.'),

  ('manager@example.com', 'Explaining error logs and stack traces',
   'Support tickets with long error logs took a while to understand.',
   'Claude', 'IT', 5, 'In use',
   'Very useful. Remove passwords and keys from logs before pasting.'),

  ('manager@example.com', 'Writing PowerShell scripts for admin tasks',
   'Small admin scripts were written from scratch every time.',
   'Copilot', 'IT', 3, 'Testing', null),

  ('manager@example.com', 'Drafting IT security awareness tips',
   'Writing a fresh security tip for the intranet every week.',
   'Gemini', 'IT', 0.75, 'Idea', null)

) as v (email, title, problem, ai_tool, department,
        hours, status, manager_comment);

commit;
