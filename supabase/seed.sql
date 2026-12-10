-- ============================================================
-- AI Use-Case Tracker — sample data
--
-- Prerequisite: the three migrations are applied AND the demo accounts exist.
-- Accounts are created through the app's sign-up form (or the Supabase
-- dashboard), because seeding auth.users by hand is fragile.
--
--   1. Sign up these accounts with the real passwords you will use:
--        manager@demo.test   (promote to manager afterwards, see below)
--        ana@demo.test
--        marko@demo.test
--        elena@demo.test
--   2. Run this file.
--   3. Promote the manager once:
--        update public.profiles set role = 'manager'
--        where id = (select id from auth.users where email = 'manager@demo.test');
--
-- Safe to re-run: departments use on conflict, use cases use where not exists.
-- Rows are inserted with auth.uid() null, which is the trusted maintenance
-- path that bypasses the guard triggers.
-- ============================================================

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;

insert into public.use_cases
  (user_id, title, problem, ai_tool, department_id,
   hours_saved_per_week, status, manager_comment, created_at)
select
  p.id,
  v.title,
  v.problem,
  v.ai_tool,
  d.id,
  v.hours,
  v.status,
  v.comment,
  now() - (v.days_ago || ' days')::interval
from (values
  ('ana@demo.test',   'Sales',     'Drafting RFP answers',        'Long RFP responses took half a day each. The first draft is now a prompt, and we edit instead of writing from scratch.', 'ChatGPT',  3.5, 'In use',   'Approved, share the prompt with the rest of Sales.', 1),
  ('marko@demo.test', 'Marketing', 'Campaign copy variants',      'Every campaign needed three headline options before review. Generating them up front removed the back-and-forth.',       'ChatGPT',  2.5, 'In use',   'Good results on the Q4 launch.',                     2),
  ('elena@demo.test', 'Finance',   'Invoice categorisation',      'About 200 incoming invoices a month had to be sorted by cost centre by hand.',                                          'Copilot',  6.0, 'In use',   'Saves roughly a full day per month.',                3),
  ('ana@demo.test',   'IT',        'Writing SQL for reports',     'Ad-hoc reporting requests meant writing joins by hand for every question from the leadership team.',                    'Copilot',  5.0, 'In use',   'Cuts report requests in half.',                      4),
  ('elena@demo.test', 'IT',        'Regex for log parsing',       'Log formats are inconsistent, so every new source needed a hand-written parser.',                                       'Other',    1.0, 'In use',   null,                                                 5),
  ('marko@demo.test', 'Marketing', 'Translation of landing pages','Website copy had to go out in four languages, and the agency turnaround was a week.',                                   'Gemini',   4.0, 'In use',   null,                                                 6),
  ('elena@demo.test', 'HR',        'Onboarding checklist drafts', 'Each new hire role needs its own onboarding plan, built from scratch.',                                                  'ChatGPT',  1.5, 'Testing',  null,                                                 7),
  ('ana@demo.test',   'Marketing', 'Proofreading press releases', 'Tone and typos were only caught in the final review round.',                                                            'Claude',   1.5, 'Testing',  null,                                                 8),
  ('ana@demo.test',   'Sales',     'Summarising call notes',      'Turning 40 minutes of call notes into five bullets took 20 minutes a call.',                                             'Claude',   1.0, 'Testing',  null,                                                 9),
  ('elena@demo.test', 'Finance',   'Month-end variance notes',    'Explaining large budget variances means pulling numbers from three systems.',                                            'Claude',   2.0, 'Idea',     null,                                                10),
  ('marko@demo.test', 'HR',        'Interview question sets',     'Structured questions per job opening, so interviews are comparable.',                                                    'Gemini',   0.5, 'Rejected', 'Questions were too generic to be useful.',          11)
) as v(email, dept, title, problem, ai_tool, hours, status, comment, days_ago)
join public.profiles p
  on p.id = (select id from auth.users u where u.email = v.email)
left join public.departments d on d.name = v.dept
where not exists (
  select 1 from public.use_cases uc
  where uc.user_id = p.id and uc.title = v.title
);

-- Sanity check: 11 use cases, 6 of them "In use", 22 hours per week.
select
  count(*)                                     as use_cases,
  count(*) filter (where status = 'In use')     as in_use,
  sum(hours_saved_per_week) filter (where status = 'In use') as hours_per_week
from public.use_cases;
