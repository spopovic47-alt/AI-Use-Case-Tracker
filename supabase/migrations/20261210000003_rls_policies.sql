-- ============================================================
-- AI Use-Case Tracker — Row Level Security
--
-- Default deny. Anonymous visitors have no table privileges at all, so a
-- logged-out request is rejected before RLS is even consulted.
-- ============================================================

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments: readable by every logged-in user, writable by nobody via the API
drop policy if exists departments_select_authenticated on public.departments;
create policy departments_select_authenticated on public.departments
  for select to authenticated
  using (true);

-- profiles: your own row, or all rows if you are a manager.
-- There is no insert policy on purpose: the security-definer trigger on
-- auth.users is the only way a profile can appear.
drop policy if exists profiles_select_own_or_manager on public.profiles;
create policy profiles_select_own_or_manager on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_manager());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- use_cases: employees own their rows, managers read all of them.
-- Column-level rules (status, manager_comment, role) are enforced by the
-- guard triggers in 0002, because RLS is per row.
drop policy if exists use_cases_select_own_or_manager on public.use_cases;
create policy use_cases_select_own_or_manager on public.use_cases
  for select to authenticated
  using (user_id = auth.uid() or public.is_manager());

drop policy if exists use_cases_insert_own on public.use_cases;
create policy use_cases_insert_own on public.use_cases
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists use_cases_update_own_or_manager on public.use_cases;
create policy use_cases_update_own_or_manager on public.use_cases
  for update to authenticated
  using (user_id = auth.uid() or public.is_manager())
  with check (user_id = auth.uid() or public.is_manager());

drop policy if exists use_cases_delete_own on public.use_cases;
create policy use_cases_delete_own on public.use_cases
  for delete to authenticated
  using (user_id = auth.uid());

grant usage on schema public to authenticated;
grant select on public.departments to authenticated;
grant select, insert, update, delete on public.profiles  to authenticated;
grant select, insert, update, delete on public.use_cases to authenticated;
grant execute on function public.is_manager() to authenticated;
