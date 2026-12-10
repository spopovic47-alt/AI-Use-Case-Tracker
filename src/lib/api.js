import { DEMO_USER, STATUSES } from '../constants'

/**
 * The only module that touches data.
 *
 * Phase 1 (now): seeded demo records in localStorage, so the UI can be built
 * without a session. Phase 2 (auth): the internals of this file are replaced
 * with supabase-js calls. Signatures and returned shapes stay identical, so no
 * page or component should need to change.
 *
 * Row shapes mirror the database tables:
 *   use_cases  -> id, user_id, title, problem, ai_tool, department_id,
 *                 hours_saved_per_week, status, manager_comment,
 *                 created_at, updated_at
 * plus two joined fields the UI needs: department (name) and author.full_name.
 */

const STORAGE_KEY = 'aiuc.use_cases.v1'

/** Small delay so loading states are real rather than theoretical. */
const LATENCY_MS = 120

/** Mirrors the profiles table. Real rows come from Supabase once auth exists. */
const PROFILES = {
  'p-ana': { id: 'p-ana', full_name: 'Ana Popović' },
  'p-marko': { id: 'p-marko', full_name: 'Marko Ilić' },
  'p-elena': { id: 'p-elena', full_name: 'Elena Novak' },
}

/** Mirrors the departments table. */
export const DEPARTMENT_ROWS = [
  { id: 'sales', name: 'Sales' },
  { id: 'marketing', name: 'Marketing' },
  { id: 'finance', name: 'Finance' },
  { id: 'hr', name: 'HR' },
  { id: 'it', name: 'IT' },
]

const DEPARTMENT_NAME = Object.fromEntries(
  DEPARTMENT_ROWS.map((d) => [d.id, d.name]),
)

function daysAgo(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(9, 0, 0, 0)
  return d.toISOString()
}

/** 11 use cases across 5 departments, matching supabase/seed.sql. */
const SEED_ROWS = [
  {
    id: 'uc-1',
    user_id: 'p-ana',
    title: 'Drafting RFP answers',
    problem:
      'Long RFP responses took half a day each. The first draft is now a prompt, and we edit instead of writing from scratch.',
    ai_tool: 'ChatGPT',
    department_id: 'sales',
    hours_saved_per_week: 3.5,
    status: 'In use',
    manager_comment: 'Approved, share the prompt with the rest of Sales.',
    created_at: daysAgo(1),
  },
  {
    id: 'uc-2',
    user_id: 'p-marko',
    title: 'Campaign copy variants',
    problem:
      'Every campaign needed three headline options before review. Generating them up front removed the back-and-forth.',
    ai_tool: 'ChatGPT',
    department_id: 'marketing',
    hours_saved_per_week: 2.5,
    status: 'In use',
    manager_comment: 'Good results on the Q4 launch.',
    created_at: daysAgo(2),
  },
  {
    id: 'uc-3',
    user_id: 'p-elena',
    title: 'Invoice categorisation',
    problem:
      'About 200 incoming invoices a month had to be sorted by cost centre by hand.',
    ai_tool: 'Copilot',
    department_id: 'finance',
    hours_saved_per_week: 6,
    status: 'In use',
    manager_comment: 'Saves roughly a full day per month.',
    created_at: daysAgo(3),
  },
  {
    id: 'uc-4',
    user_id: 'p-ana',
    title: 'Writing SQL for reports',
    problem:
      'Ad-hoc reporting requests meant writing joins by hand for every question from the leadership team.',
    ai_tool: 'Copilot',
    department_id: 'it',
    hours_saved_per_week: 5,
    status: 'In use',
    manager_comment: 'Cuts report requests in half.',
    created_at: daysAgo(4),
  },
  {
    id: 'uc-5',
    user_id: 'p-elena',
    title: 'Regex for log parsing',
    problem:
      'Log formats are inconsistent, so every new source needed a hand-written parser.',
    ai_tool: 'Other',
    department_id: 'it',
    hours_saved_per_week: 1,
    status: 'In use',
    manager_comment: null,
    created_at: daysAgo(5),
  },
  {
    id: 'uc-6',
    user_id: 'p-marko',
    title: 'Translation of landing pages',
    problem:
      'Website copy had to go out in four languages, and the agency turnaround was a week.',
    ai_tool: 'Gemini',
    department_id: 'marketing',
    hours_saved_per_week: 4,
    status: 'In use',
    manager_comment: null,
    created_at: daysAgo(6),
  },
  {
    id: 'uc-7',
    user_id: 'p-elena',
    title: 'Onboarding checklist drafts',
    problem: 'Each new hire role needs its own onboarding plan, built from scratch.',
    ai_tool: 'ChatGPT',
    department_id: 'hr',
    hours_saved_per_week: 1.5,
    status: 'Testing',
    manager_comment: null,
    created_at: daysAgo(7),
  },
  {
    id: 'uc-8',
    user_id: 'p-ana',
    title: 'Proofreading press releases',
    problem: 'Tone and typos were only caught in the final review round.',
    ai_tool: 'Claude',
    department_id: 'marketing',
    hours_saved_per_week: 1.5,
    status: 'Testing',
    manager_comment: null,
    created_at: daysAgo(8),
  },
  {
    id: 'uc-9',
    user_id: 'p-ana',
    title: 'Summarising call notes',
    problem: 'Turning 40 minutes of call notes into five bullets took 20 minutes a call.',
    ai_tool: 'Claude',
    department_id: 'sales',
    hours_saved_per_week: 1,
    status: 'Testing',
    manager_comment: null,
    created_at: daysAgo(9),
  },
  {
    id: 'uc-10',
    user_id: 'p-elena',
    title: 'Month-end variance notes',
    problem: 'Explaining large budget variances means pulling numbers from three systems.',
    ai_tool: 'Claude',
    department_id: 'finance',
    hours_saved_per_week: 2,
    status: 'Idea',
    manager_comment: null,
    created_at: daysAgo(10),
  },
  {
    id: 'uc-11',
    user_id: 'p-marko',
    title: 'Interview question sets',
    problem: 'Structured questions per job opening, so interviews are comparable.',
    ai_tool: 'Gemini',
    department_id: 'hr',
    hours_saved_per_week: 0.5,
    status: 'Rejected',
    manager_comment: 'Questions were too generic to be useful.',
    created_at: daysAgo(11),
  },
]

function delay() {
  return new Promise((resolve) => {
    window.setTimeout(resolve, LATENCY_MS)
  })
}

function writeStore(rows) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
}

function readStore() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    } catch {
      // fall through and reseed on malformed data
    }
  }
  const seeded = SEED_ROWS.map((row) => ({ ...row }))
  writeStore(seeded)
  return seeded
}

/** Attach the joined fields the database provides via foreign keys. */
function decorate(row) {
  const profile = PROFILES[row.user_id]
  return {
    ...row,
    department: DEPARTMENT_NAME[row.department_id] ?? null,
    author: profile ? { full_name: profile.full_name } : null,
  }
}

const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at)

/* ------------------------------------------------------------------ reads */

/** @returns {Promise<Array>} the current user's own use cases, newest first */
export async function listMyUseCases(userId = DEMO_USER.id) {
  await delay()
  return readStore()
    .filter((row) => row.user_id === userId)
    .sort(byNewest)
    .map(decorate)
}

/**
 * @param {{ status?: string, department_id?: string }} filters
 * @returns {Promise<Array>} every use case, newest first
 */
export async function listAllUseCases(filters = {}) {
  await delay()
  const { status = 'all', department_id = 'all' } = filters
  return readStore()
    .filter((row) => (status === 'all' ? true : row.status === status))
    .filter((row) =>
      department_id === 'all' ? true : row.department_id === department_id,
    )
    .sort(byNewest)
    .map(decorate)
}

/** @returns {Promise<object>} one decorated use case */
export async function getUseCase(id) {
  await delay()
  const row = readStore().find((item) => item.id === id)
  if (!row) throw new Error('That use case no longer exists.')
  return decorate(row)
}

/** @returns {Promise<Array<{ id: string, name: string }>>} */
export async function listDepartments() {
  await delay()
  return DEPARTMENT_ROWS
}

/**
 * Aggregates for the manager dashboard. Only "In use" rows count towards saved
 * hours, which is the rule the whole project is built around.
 */
export async function getDashboard() {
  await delay()
  const rows = readStore()
  const inUse = rows.filter((row) => row.status === 'In use')

  const sum = (list) =>
    list.reduce((total, row) => total + Number(row.hours_saved_per_week || 0), 0)

  const countByStatus = STATUSES.map((status) => ({
    status,
    count: rows.filter((row) => row.status === status).length,
  }))

  const hoursByDepartment = DEPARTMENT_ROWS.map((dept) => ({
    department: dept.name,
    departmentId: dept.id,
    hours: sum(inUse.filter((row) => row.department_id === dept.id)),
  }))
    .filter((entry) => entry.hours > 0)
    .sort((a, b) => b.hours - a.hours)

  const toolUsage = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']
    .map((tool) => ({
      tool,
      count: rows.filter((row) => row.ai_tool === tool).length,
    }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count)

  return {
    totalHoursInUse: sum(inUse),
    totalUseCases: rows.length,
    inUseCount: inUse.length,
    hoursByDepartment,
    countByStatus,
    toolUsage,
    departmentCount: new Set(rows.map((row) => row.department_id)).size,
  }
}

/* ------------------------------------------------------------------ writes */

/**
 * Creates a use case owned by the current user. Status is always Idea and the
 * manager comment is always empty: the database enforces this with
 * guard_use_case_insert(), and so does this function.
 *
 * @param {{ title: string, problem: string, ai_tool: string,
 *           department_id: string, hours_saved_per_week: number }} input
 */
export async function createUseCase(input) {
  await delay()
  const now = new Date().toISOString()
  const row = {
    id: `uc-${Math.random().toString(36).slice(2, 10)}`,
    user_id: DEMO_USER.id,
    title: input.title.trim(),
    problem: input.problem.trim(),
    ai_tool: input.ai_tool,
    department_id: input.department_id || null,
    hours_saved_per_week: Number(input.hours_saved_per_week) || 0,
    status: 'Idea',
    manager_comment: null,
    created_at: now,
    updated_at: now,
  }
  const rows = readStore()
  writeStore([row, ...rows])
  return decorate(row)
}

/**
 * Updates the author-owned fields only. Status and manager_comment are not
 * accepted here, on purpose.
 */
export async function updateUseCase(id, input) {
  await delay()
  const rows = readStore()
  const index = rows.findIndex((row) => row.id === id)
  if (index === -1) throw new Error('That use case no longer exists.')
  if (rows[index].user_id !== DEMO_USER.id) {
    throw new Error('You can only edit your own use cases.')
  }

  const updated = {
    ...rows[index],
    title: input.title.trim(),
    problem: input.problem.trim(),
    ai_tool: input.ai_tool,
    department_id: input.department_id || null,
    hours_saved_per_week: Number(input.hours_saved_per_week) || 0,
    updated_at: new Date().toISOString(),
  }
  rows[index] = updated
  writeStore(rows)
  return decorate(updated)
}

/** @returns {Promise<void>} */
export async function deleteUseCase(id) {
  await delay()
  const rows = readStore()
  const row = rows.find((item) => item.id === id)
  if (!row) throw new Error('That use case no longer exists.')
  if (row.user_id !== DEMO_USER.id) {
    throw new Error('You can only delete your own use cases.')
  }
  writeStore(rows.filter((item) => item.id !== id))
}

/**
 * The manager path. In the database these two columns are the only things a
 * manager may write, and only a manager may write them.
 */
export async function reviewUseCase(id, { status, manager_comment }) {
  await delay()
  const rows = readStore()
  const index = rows.findIndex((row) => row.id === id)
  if (index === -1) throw new Error('That use case no longer exists.')

  rows[index] = {
    ...rows[index],
    status,
    manager_comment: manager_comment.trim() || null,
    updated_at: new Date().toISOString(),
  }
  writeStore(rows)
  return decorate(rows[index])
}

/** Wipe local demo data and reseed. Handy while building the UI. */
export async function resetDemoData() {
  await delay()
  writeStore(SEED_ROWS.map((row) => ({ ...row })))
}
