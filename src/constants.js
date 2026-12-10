/**
 * These values mirror the check constraints in
 * supabase/migrations/20261210000001_schema.sql.
 * Changing one means changing the migration, the form, the filters and the
 * dashboard together.
 */
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const REPO_URL = 'https://github.com/spopovic47-alt/AI-Use-Case-Tracker'

/** Badge classes per status. Kept next to STATUSES so they cannot drift. */
export const STATUS_BADGE = {
  Idea: 'bg-slate-100 text-slate-700 ring-slate-200',
  Testing: 'bg-amber-50 text-amber-800 ring-amber-200',
  'In use': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Rejected: 'bg-rose-50 text-rose-800 ring-rose-200',
}

/**
 * Shown on the login page so the grader can test the manager role.
 * The account exists in Supabase; this object is display only.
 */
export const DEMO_MANAGER = {
  email: 'manager@demo.test',
  password: 'Demo1234!',
}
