-- ============================================================
-- AI Use-Case Tracker — screenshot attachment (column + guard)
--
-- One optional image per use case. The column stores the object key inside
-- the private 'screenshots' bucket (see 20261210000005), never a URL:
-- signed URLs expire, so they are minted at read time by the app.
-- ============================================================

alter table public.use_cases
  add column if not exists screenshot_path text;

-- Shape guard: null, or a key that starts with the use-cases/ prefix. The
-- bucket policies in 0002 parse the folder name as the use case id.
alter table public.use_cases
  drop constraint if exists use_cases_screenshot_path_shape;
alter table public.use_cases
  add constraint use_cases_screenshot_path_shape
  check (
    screenshot_path is null
    or (
      length(screenshot_path) between 1 and 512
      and screenshot_path like 'use-cases/%'
    )
  );

-- Same column-level rule as before, extended to the screenshot. A manager
-- may read every image but never swap or clear the author's one. An employee
-- editing another employee's row is already blocked by RLS.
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
    or new.hours_saved_per_week is distinct from old.hours_saved_per_week
    or new.screenshot_path      is distinct from old.screenshot_path then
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
