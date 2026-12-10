-- ============================================================
-- AI Use-Case Tracker — schema
-- Apply in order: 0001 schema, 0002 functions/triggers, 0003 RLS.
-- ============================================================

create table if not exists public.departments (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null,
  department_id uuid references public.departments(id),
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table if not exists public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles(id) on delete cascade,
  title                text not null check (length(btrim(title)) > 0),
  problem              text not null check (length(btrim(problem)) > 0),
  ai_tool              text not null default 'Other'
                       check (ai_tool in ('ChatGPT','Claude','Copilot','Gemini','Other')),
  department_id        uuid references public.departments(id),
  hours_saved_per_week numeric(6,2) not null default 0
                       check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea','Testing','In use','Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists use_cases_user_id_idx       on public.use_cases (user_id);
create index if not exists use_cases_status_idx        on public.use_cases (status);
create index if not exists use_cases_department_id_idx on public.use_cases (department_id);
create index if not exists use_cases_created_at_idx    on public.use_cases (created_at desc);
