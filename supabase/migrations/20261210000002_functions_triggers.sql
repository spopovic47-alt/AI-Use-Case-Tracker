-- ============================================================
-- AI Use-Case Tracker — functions and triggers
--
-- Everything here exists to enforce a rule that Row Level Security cannot
-- express, because RLS works per row and not per column.
-- ============================================================

-- Role lookup as SECURITY DEFINER. Policies on profiles cannot query profiles
-- directly without infinite recursion.
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'manager' from public.profiles where id = auth.uid()),
    false
  );
$$;

-- Every sign-up becomes an employee. role is hardcoded here, never read from
-- metadata, so nobody can self-promote through the sign-up form.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    (nullif(new.raw_user_meta_data ->> 'department_id', ''))::uuid,
    'employee'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Status is forced on create. An employee cannot insert an "In use" row with
-- inflated hours to skew the dashboard.
create or replace function public.guard_use_case_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;              -- SQL editor / service_role
  end if;

  if not public.is_manager() then
    new.status := 'Idea';
    new.manager_comment := null;
  end if;

  return new;
end;
$$;

drop trigger if exists use_cases_guard_insert on public.use_cases;
create trigger use_cases_guard_insert
  before insert on public.use_cases
  for each row execute function public.guard_use_case_insert();

-- The per-column rule that RLS cannot express:
--   * nobody but a manager writes status or manager_comment
--   * a manager never rewrites the author's own content
--   * ownership and creation time are immutable
create or replace function public.guard_use_case_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;              -- SQL editor / service_role
  end if;

  if new.user_id <> old.user_id or new.created_at <> old.created_at then
    raise exception 'user_id and created_at cannot be changed';
  end if;

  if old.user_id <> auth.uid() then
    if new.title                is distinct from old.title
    or new.problem              is distinct from old.problem
    or new.ai_tool              is distinct from old.ai_tool
    or new.department_id        is distinct from old.department_id
    or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'Managers can only change status and manager_comment';
    end if;
  end if;

  if not public.is_manager() then
    if new.status is distinct from old.status then
      raise exception 'Only a manager can change status';
    end if;
    if new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change manager_comment';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists use_cases_guard_update on public.use_cases;
create trigger use_cases_guard_update
  before update on public.use_cases
  for each row execute function public.guard_use_case_update();

-- A user can edit their own profile but never their own role.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;              -- dashboard, SQL editor / service_role
  end if;

  if new.id <> old.id then
    raise exception 'profile id cannot be changed';
  end if;

  if new.role is distinct from old.role and not public.is_manager() then
    raise exception 'Only a manager can change a role';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists use_cases_touch_updated_at on public.use_cases;
create trigger use_cases_touch_updated_at
  before update on public.use_cases
  for each row execute function public.touch_updated_at();
