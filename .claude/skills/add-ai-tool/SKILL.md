---
name: add-ai-tool
description: Add or remove an allowed AI tool across the database check constraint and the shared constants, then verify the form and dashboard. Use whenever the AI_TOOLS list in the tracker has to change.
---

# Add or remove an AI tool

The allowed tools live in two places that must agree: the `check` constraint on
`use_cases.ai_tool` and `AI_TOOLS` in `src/constants.js`. The database wins - a
value the constraint rejects never reaches the UI, so change the migration
first and the constants second. Never reuse or edit an old migration.

## 1. New migration

Add `supabase/migrations/<timestamp>_ai_tool_<name>.sql` with a timestamp later
than the last file in that folder. Postgres named the inline constraint for us,
so drop it by name and recreate it with the full list:

```sql
alter table public.use_cases
  drop constraint use_cases_ai_tool_check;

alter table public.use_cases
  add constraint use_cases_ai_tool_check
  check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other', 'NewTool'));
```

Removing a tool is two steps in one migration: first rewrite the rows that use
it, then tighten the constraint, otherwise the `alter table` fails on existing
data.

```sql
update public.use_cases set ai_tool = 'Other' where ai_tool = 'OldTool';
```

## 2. Shared constants

Edit `AI_TOOLS` in `src/constants.js` to the same list, in the same order. Its
file comment already points at the migration, so the two are reviewed together.

## 3. Check the screens

- `src/pages/UseCaseForm.jsx` renders the select from `AI_TOOLS` - no edit
  needed, just confirm the new option appears in order.
- `src/pages/Dashboard.jsx` builds the "Most used AI tools" chart from the rows
  it reads, so it picks the new tool up on its own.
- `src/pages/Review.jsx` filters by status and department only, so there is no
  tool filter to update.

If the new tool is used in `supabase/seed.sql`, update those rows too and reload
the seed.

## 4. Verify

1. Apply the migration to Supabase, then confirm the tool list in the form.
2. As an employee, create a use case with the new tool and check the row saves.
3. In the SQL editor, confirm a bogus value is rejected:
   `update public.use_cases set ai_tool = 'Nope' where id = '<some id>';`
   must fail on the check constraint.
4. `npm run build` and `npm run lint` pass before the PR.

## Done means

Constraint and constants match, the form offers the value, the dashboard counts
it once data exists, and the database still refuses anything outside the list.
