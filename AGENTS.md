# AGENTS.md

Instructions for AI coding agents working in this repository.
This is the AI Use-Case Tracker. Read this file before writing any code.

## What this project is

A web app where employees log how they use AI at work and a manager reviews the
submissions. It reports hours saved per week by tool and by department.

- Repository: https://github.com/spopovic47-alt/AI-Use-Case-Tracker
- Working app: https://ai-use-case-trackerup.netlify.app (deploys from `main`)
- The login page must show the demo manager's email and password, because the
  grader needs to test both roles.

## Stack

- Vite + React + JavaScript (no TypeScript)
- Tailwind CSS v4 (`@tailwindcss/vite`, no `tailwind.config.js`, no PostCSS file)
- supabase-js v2 (Postgres, Auth, Row Level Security)
- Netlify, free tier, auto-deploy on merge to `main`
- No backend of our own. No server code except optional Supabase Edge Functions.

## Commands

```bash
npm install
npm run dev          # dev server on http://localhost:5173
npm run build        # production build - must pass before any merge
npm run preview      # serve the production build locally
npm run lint
```

## Environment

`.env` is git-ignored and never committed and holds two variables:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

`.env.example` is committed with the same names and no values.

**Only the publishable (anon) key is ever used in the frontend.** The
`service_role` key must never appear in this repository, in frontend code, or in
Netlify environment variables. Privileged behaviour belongs in a Supabase Edge
Function with the key held as a Supabase secret.

## Build phases

1. **UI shell (done, branch `phase/1-ui`).** Routes, pages and components, built
   against seeded local records.
2. **Auth (done, branch `phase/2-auth`, merged in PR #1).** Sign-up, login,
   logout, route guards and the department step after sign-up. `src/lib/api.js`
   now queries Supabase with the logged-in user's JWT.
3. **Deploy (branch `phase/3-deploy`).** Netlify builds `main` from
   `netlify.toml`, the SPA redirect survives a hard refresh, the README covers
   setup and demo accounts, and the first project skill ships in
   `.claude/skills/add-ai-tool/`.
4. **Screenshot attachment (branch `phase/4-screenshot`).** One optional image
   per use case, stored in a private Supabase Storage bucket, readable by the
   author and managers only.
5. **Stretch:** Edge Function auto-categorisation.

`src/lib/api.js` remains the only module that touches data, which is what keeps
the rest of the app independent of the storage layer.

## Folder structure

```
src/
  components/     shared UI: layout, footer, form fields, status badge, table,
                  empty state
  pages/          one file per route
  lib/            api.js (data seam), auth.jsx (session), supabase.js (client),
                  format.js (helpers)
  constants.js    AI_TOOLS, STATUSES, screenshot limits, demo credentials
  App.jsx         routes
  main.jsx        entry
public/
  _redirects      /* /index.html 200   (required for Netlify SPA routing)
supabase/
  migrations/     schema, triggers, RLS policies - all SQL lives here
  seed.sql        sample data
.claude/skills/   custom skills, one folder per skill
netlify.toml      build command, publish dir, node version, SPA redirect
```

## Routes

| Route | Access | Purpose |
|---|---|---|
| `/` | employee | My use cases |
| `/use-cases/new` | employee | Create form |
| `/use-cases/:id/edit` | owner only | Edit form |
| `/review` | manager | All use cases, filters, status, comment |
| `/dashboard` | manager | Totals, per-status, per-department, per-tool |
| `/login` | public | Sign in, plus the demo manager credentials |
| `/signup` | public | Sign up |
| `/onboarding` | employee | Department step right after sign-up |

`/login` and `/signup` are the only public routes. Everything else is wrapped in
`RequireAuth`; `/review` and `/dashboard` add `RequireManager`. Those redirects
are convenience only - the database refuses a non-manager's writes regardless.

## Data model

Table and column names are fixed. Do not rename them.

- **departments**: `id` uuid PK, `name` text, `created_at`
- **profiles**: `id` uuid PK -> `auth.users`, `full_name` text, `department_id`
  uuid -> `departments`, `role` text (`employee` | `manager`, default `employee`),
  `created_at`
- **use_cases**: `id` uuid PK, `user_id` uuid -> `profiles`, `title` text,
  `problem` text, `ai_tool` text (ChatGPT | Claude | Copilot | Gemini | Other),
  `department_id` uuid -> `departments`, `hours_saved_per_week` numeric,
  `status` text (Idea | Testing | In use | Rejected, default `Idea`),
  `manager_comment` text, `screenshot_path` text (nullable object key),
  `created_at`, `updated_at`

`AI_TOOLS` and `STATUSES` in `src/constants.js` mirror the database `check`
constraints exactly. Changing an allowed value means touching the migration, the
constants file, the form, the filters and the dashboard - never just one.

## Security: already implemented in the database

The database is the security boundary. Hiding a button in React is not security -
if the database permits an operation, anyone can perform it from the browser
console. All of the following is live and was verified with real JWT sessions.

Migration `20261210000001_schema.sql`
- three tables, `check` constraints on `ai_tool`, `status`, `hours_saved_per_week`
- indexes on `use_cases.user_id`, `status`, `department_id`, `created_at`

Migration `20261210000002_functions_triggers.sql`
- `is_manager()` - SECURITY DEFINER role lookup, avoids RLS self-recursion
- `handle_new_user()` on `auth.users` - creates the profile, hardcodes
  `role = 'employee'`, never reads role from metadata
- `guard_use_case_insert()` - forces `status = 'Idea'` and `manager_comment = null`
- `guard_use_case_update()` - blocks `status`/`manager_comment` writes by
  non-managers, blocks content rewrites by managers on other people's rows,
  blocks `user_id`/`created_at` changes
- `guard_profile_update()` - blocks `role` changes by non-managers
- `touch_updated_at()` - maintains `updated_at`

Migration `20261210000003_rls_policies.sql`
- RLS on for every table, default-deny
- `departments`: read for `authenticated` only (no grant for `anon`)
- `profiles`: own row, or all rows for a manager; update own row only;
  no insert policy, the security-definer trigger is the only way in
- `use_cases`: select/update own-or-manager, insert own only, delete own only

Migration `20261210000004_use_case_screenshot.sql`
- `screenshot_path` text, nullable, checked to start with `use-cases/`
- `guard_use_case_update()` was re-created so a manager cannot change another
  author's `screenshot_path`

Migration `20261210000005_screenshots_storage.sql`
- private `screenshots` bucket, 2 MB limit, PNG/JPEG/WebP only
- objects keyed `use-cases/<use_case_id>/<uuid>.<ext>`; the second folder
  segment names the row
- Storage RLS: read for the author or any manager, insert/update/delete for the
  author only. A manager can view an image but never replace or delete it
- the app stores the key, never a URL; reads use short-lived signed URLs minted
  through `src/lib/api.js`

Rules for any future change:
1. RLS stays on for every table. A new table ships with policies, or it is
   unreachable by design.
2. All SQL lives in `supabase/migrations/` with a sequential timestamp prefix.
   Never make an undocumented change in the Supabase dashboard.
3. Any new policy or trigger ships with an explanation of what it blocks.
4. `auth.uid() is null` in a guard function means SQL editor or service_role -
   that is the trusted maintenance path, including promoting the manager.
5. Employees never write `status` or `manager_comment`; managers never write
   author content.

### Manual security checks

- Employee A cannot read, edit or delete Employee B's use case.
- Employee A cannot change `status` or `manager_comment` on its own use case.
- An employee cannot change its own `role`, or sign up as a manager.
- A logged-out visitor cannot read any table.
- Employee B cannot get a signed URL for Employee A's screenshot, and cannot
  upload into A's folder; the manager can read every screenshot but cannot
  upload, replace or delete one.

## Product rules

- A new use case always starts as `status = 'Idea'`. The form never sets status.
- The employee never sees a status or comment editor. The manager never edits
  title, problem, tool, department or hours.
- "Hours saved" totals count only `status = 'In use'`.
- Dashboards and lists show computed numbers. No hardcoded figures.
- Sample data: at least 10 use cases across at least 3 departments, so the
  dashboard is non-zero. It lives in `supabase/seed.sql` and is loaded into the
  database, never faked in the UI.
- The footer shows only the one-line tagline on every page. There is no
  repository link there (removed on request) - do not re-add one.
- Department is collected right after sign-up, not during it, because the
  sign-up form has no session and therefore cannot read `departments`.

## Code conventions

- JavaScript with JSDoc comments describing row shapes. No TypeScript.
- One Supabase client instance in `src/lib/supabase.js`, built from env vars.
- All data access goes through functions in `src/lib/api.js`. Pages never import
  the Supabase client.
- Pages own data fetching and mutations; components stay presentational.
- Handle three states for every async view: loading, error, empty.
- Forms validate on the client for usability and rely on database constraints
  for truth.
- Never surface a raw Supabase error to the user; log it, show a plain message.
- Class names come from Tailwind utilities. No ad-hoc colours outside the palette.
- No new dependency without a stated reason in the PR description.

## Git workflow

- `main` is always deployable and is what Netlify deploys.
- One branch per phase, named `phase/<number>-<slug>`: `phase/1-ui`,
  `phase/2-auth`, `phase/3-deploy`. Never commit directly to `main`.
- Merge into `main` only through a pull request.
- Commit often, with messages that describe what changed.
- Never commit `.env`, keys or secrets. Check `git diff --cached` before committing.
- `.env.example` always mirrors the variables in `.env`.

## Custom skills

Project-specific skills live in `.claude/skills/<skill-name>/SKILL.md`. When a
task repeats across features, propose a skill for it, use it at least once, and
commit it.

- `add-ai-tool` (shipped) - add or remove an allowed tool across the check
  constraint, `AI_TOOLS`, the form and the seed.
- Candidate: `new-dashboard-card` - a new aggregate on `/dashboard`.

## Definition of done for any feature

- Works on the dev server and later on the deployed Netlify URL.
- Routes survive a hard refresh (no 404).
- Loading, error and empty states handled.
- Security checked from an employee session, not just as a manager.
- `npm run build` passes.
- Merged via PR with a description of what changed and how it was verified.
