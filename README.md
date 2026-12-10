# AI Use-Case Tracker

Employees log how they use AI at work, a manager reviews the submissions, and a
dashboard reports hours saved per week by department and by tool.

- **Live app:** https://ai-use-case-trackerup.netlify.app
- **Repo rules for contributors and agents:** see [AGENTS.md](AGENTS.md)

## Stack

Vite + React (JavaScript, no TypeScript) and Tailwind CSS v4, backed by
Supabase for Postgres, Auth and Row Level Security. Deployed on Netlify.

## Run it locally

```bash
npm install
cp .env.example .env    # then fill in the two values below
npm run dev             # http://localhost:5173
```

`.env` needs both variables. Only the publishable (anon) key is used in the
frontend; the `service_role` key never belongs in this repository.

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Other commands: `npm run build`, `npm run preview`, `npm run lint`.

## Demo accounts

The login page shows these, because the app has two roles and both need testing.

| Role | Email | Password |
|---|---|---|
| Manager | `manager@demo.test` | `Demo1234!` |
| Employee | `ana@demo.test` | `Demo1234!` |
| Employee | `marko@demo.test` | `Demo1234!` |
| Employee | `elena@demo.test` | `Demo1234!` |

Sign up to create your own employee account; the department step follows
straight after.

## What each role can do

- **Employee:** create a use case (always starts as `Idea`), attach one
  screenshot, edit or delete their own, read the manager's status and comment.
  Never writes status.
- **Manager:** see every use case, view the screenshot, filter by status and
  department, set status, leave one comment, and read the dashboard. Never edits
  what an employee wrote and never replaces or deletes their image.

Row Level Security in the database enforces this, not the UI. The migrations in
`supabase/migrations/` are the source of truth; `supabase/seed.sql` loads the
sample data.

## Screenshots

Each use case can carry one image (PNG, JPEG or WebP, up to 2 MB). It lives in a
private Supabase Storage bucket named `screenshots`, keyed
`use-cases/<use_case_id>/<file>`. The row stores only that key; the app mints a
short-lived signed URL when it renders, so the author and managers can view the
image while nobody else can. Storage policies mirror the table policies:
read for the author or a manager, write only for the author.

Create the bucket and its policies by applying
`supabase/migrations/20261210000005_screenshots_storage.sql` together with
`20261210000004_use_case_screenshot.sql`. Applying them is required before the
new list query works, because it selects the `screenshot_path` column.

## Deploy

Netlify builds `main` with `npm run build` and publishes `dist` (see
`netlify.toml`). Merge a pull request into `main` and the site redeploys.
Environment variables are set in the Netlify UI, never in the repo.
