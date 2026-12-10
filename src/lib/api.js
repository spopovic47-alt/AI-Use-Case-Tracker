import { supabase } from './supabase'
import {
  SCREENSHOT_BUCKET,
  SCREENSHOT_MAX_BYTES,
  SCREENSHOT_TYPES,
  SCREENSHOT_URL_TTL,
  STATUSES,
} from '../constants'

/**
 * The only module that touches data.
 *
 * Every query runs with the logged-in user's JWT, so Row Level Security decides
 * what comes back. There is no user_id filter standing in for security: an
 * employee asking for another employee's row simply gets nothing.
 */

const SELECT = `
  id, user_id, title, problem, ai_tool, department_id,
  hours_saved_per_week, status, manager_comment, screenshot_path,
  created_at, updated_at,
  department:departments(name),
  author:profiles(full_name)
`

/** Turn a Postgres/PostgREST failure into something a person can read. */
function fail(error) {
  if (!error) return new Error('Something went wrong.')
  const message = error.message ?? String(error)

  if (error.code === '42501') {
    return new Error('You do not have permission to do that.')
  }
  if (error.code === 'P0001') {
    return new Error(message)
  }
  if (error.code === '23514') {
    return new Error('Some of those values are not allowed.')
  }
  if (error.code === 'PGRST116') {
    return new Error('That use case no longer exists.')
  }
  if (/jwt|session|refresh token/i.test(message)) {
    return new Error('Your session expired. Please log in again.')
  }

  // Storage failures arrive with a status code rather than a Postgres code.
  const status = error.statusCode ?? error.status
  if (status === 413 || /too large|exceeded the maximum/i.test(message)) {
    return new Error('That image is too large. Keep it under 2 MB.')
  }
  if (status === 415 || /mime|content.?type|not supported/i.test(message)) {
    return new Error('Use a PNG, JPEG or WebP image.')
  }
  if (status === 403 || /row-level security|not authorized/i.test(message)) {
    return new Error('You do not have permission to do that.')
  }
  return new Error(message)
}

/** Flatten the embedded rows into the shape the UI expects. */
function shape(row) {
  return {
    ...row,
    department: row.department ? row.department.name : null,
    author: row.author ?? null,
  }
}

async function currentUserId() {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new Error('Your session expired. Please log in again.')
  return data.user.id
}

/* ------------------------------------------------------------------ reads */

/** @returns {Promise<Array>} the given user's own use cases, newest first */
export async function listMyUseCases(userId) {
  const id = userId ?? (await currentUserId())
  const { data, error } = await supabase
    .from('use_cases')
    .select(SELECT)
    .eq('user_id', id)
    .order('created_at', { ascending: false })

  if (error) throw fail(error)
  return (data ?? []).map(shape)
}

/**
 * @param {{ status?: string, department_id?: string }} filters
 * @returns {Promise<Array>} every use case visible to the caller
 */
export async function listAllUseCases(filters = {}) {
  const { status = 'all', department_id = 'all' } = filters

  let query = supabase
    .from('use_cases')
    .select(SELECT)
    .order('created_at', { ascending: false })

  if (status !== 'all') query = query.eq('status', status)
  if (department_id !== 'all') query = query.eq('department_id', department_id)

  const { data, error } = await query
  if (error) throw fail(error)
  return (data ?? []).map(shape)
}

/** @returns {Promise<object>} one use case */
export async function getUseCase(id) {
  const { data, error } = await supabase
    .from('use_cases')
    .select(SELECT)
    .eq('id', id)
    .maybeSingle()

  if (error) throw fail(error)
  if (!data) throw new Error('That use case no longer exists.')
  return shape(data)
}

/** @returns {Promise<Array<{ id: string, name: string }>>} */
export async function listDepartments() {
  const { data, error } = await supabase
    .from('departments')
    .select('id, name')
    .order('name')

  if (error) throw fail(error)
  return data ?? []
}

/**
 * Aggregates for the manager dashboard. Only "In use" rows count towards saved
 * hours.
 */
export async function getDashboard() {
  const { data, error } = await supabase
    .from('use_cases')
    .select('status, department_id, hours_saved_per_week, ai_tool, department:departments(id, name)')

  if (error) throw fail(error)

  const rows = data ?? []
  const inUse = rows.filter((row) => row.status === 'In use')
  const sum = (list) =>
    list.reduce((total, row) => total + Number(row.hours_saved_per_week || 0), 0)

  const departments = new Map()
  for (const row of rows) {
    if (row.department) {
      departments.set(row.department.id, row.department.name)
    }
  }

  const countByStatus = STATUSES.map((status) => ({
    status,
    count: rows.filter((row) => row.status === status).length,
  }))

  const hoursByDepartment = [...departments.entries()]
    .map(([id, name]) => ({
      departmentId: id,
      department: name,
      hours: sum(inUse.filter((row) => row.department_id === id)),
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
    departmentCount: new Set(rows.map((row) => row.department_id).filter(Boolean)).size,
  }
}

/* ------------------------------------------------------------------ writes */

/**
 * Creates a use case owned by the current user. Status is not sent: the
 * database forces 'Idea' with guard_use_case_insert().
 *
 * @param {{ title: string, problem: string, ai_tool: string,
 *           department_id: string|null, hours_saved_per_week: number }} input
 */
export async function createUseCase(input) {
  const userId = await currentUserId()

  const { data, error } = await supabase
    .from('use_cases')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      problem: input.problem.trim(),
      ai_tool: input.ai_tool,
      department_id: input.department_id || null,
      hours_saved_per_week: Number(input.hours_saved_per_week) || 0,
    })
    .select(SELECT)
    .single()

  if (error) throw fail(error)
  return shape(data)
}

/**
 * Updates the author-owned fields only. Status and manager_comment are not
 * accepted here, on purpose: the guard trigger rejects them anyway.
 */
export async function updateUseCase(id, input) {
  const { data, error } = await supabase
    .from('use_cases')
    .update({
      title: input.title.trim(),
      problem: input.problem.trim(),
      ai_tool: input.ai_tool,
      department_id: input.department_id || null,
      hours_saved_per_week: Number(input.hours_saved_per_week) || 0,
    })
    .eq('id', id)
    .select(SELECT)
    .single()

  if (error) throw fail(error)
  return shape(data)
}

/**
 * Removes the image before the row, because the Storage delete policy checks
 * that the owning use case still exists. A failed object removal is harmless:
 * deleting the row makes the object unreachable anyway.
 *
 * @param {string} id
 * @param {string|null} [screenshotPath]
 * @returns {Promise<void>}
 */
export async function deleteUseCase(id, screenshotPath = null) {
  if (screenshotPath) {
    try {
      await supabase.storage.from(SCREENSHOT_BUCKET).remove([screenshotPath])
    } catch {
      /* orphaned object, harmless */
    }
  }

  const { error } = await supabase.from('use_cases').delete().eq('id', id)
  if (error) throw fail(error)
}

/** The manager path: status and comment only, enforced in the database. */
export async function reviewUseCase(id, { status, manager_comment }) {
  const { data, error } = await supabase
    .from('use_cases')
    .update({
      status,
      manager_comment: manager_comment.trim() || null,
    })
    .eq('id', id)
    .select(SELECT)
    .single()

  if (error) throw fail(error)
  return shape(data)
}

/* --------------------------------------------------------------- screenshots */

const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

/**
 * Uploads one image for a use case the caller owns. The key is
 * use-cases/<useCaseId>/<uuid>.<ext> because Storage policies read the second
 * folder segment to decide access.
 *
 * @param {File} file
 * @param {string} useCaseId
 * @returns {Promise<string>} the object key stored in use_cases.screenshot_path
 */
export async function uploadScreenshot(file, useCaseId) {
  if (!SCREENSHOT_TYPES.includes(file.type)) {
    throw new Error('Use a PNG, JPEG or WebP image.')
  }
  if (file.size > SCREENSHOT_MAX_BYTES) {
    throw new Error('That image is too large. Keep it under 2 MB.')
  }

  const path = `use-cases/${useCaseId}/${crypto.randomUUID()}.${EXTENSIONS[file.type]}`
  const { error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .upload(path, file, { contentType: file.type, cacheControl: '3600' })

  if (error) throw fail(error)
  return path
}

/**
 * Points a use case at an uploaded image, or clears it with null. Only the
 * author's own row is writable; the trigger rejects a manager doing this.
 *
 * @param {string} id
 * @param {string|null} path
 * @returns {Promise<object>}
 */
export async function setScreenshotPath(id, path) {
  const { data, error } = await supabase
    .from('use_cases')
    .update({ screenshot_path: path })
    .eq('id', id)
    .select(SELECT)
    .single()

  if (error) throw fail(error)
  return shape(data)
}

/**
 * Signs many keys in one round trip. Private-bucket reads go through this,
 * never a public URL.
 *
 * @param {Array<string|null|undefined>} paths
 * @returns {Promise<Map<string, string>>} key -> signed URL, only for successes
 */
export async function getScreenshotUrls(paths) {
  const keys = [...new Set((paths ?? []).filter(Boolean))]
  if (keys.length === 0) return new Map()

  const { data, error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .createSignedUrls(keys, SCREENSHOT_URL_TTL)

  if (error) throw fail(error)

  const map = new Map()
  for (const item of data ?? []) {
    if (!item.error && item.signedUrl) map.set(item.path, item.signedUrl)
  }
  return map
}

/**
 * @param {string} path
 * @returns {Promise<string|null>} a signed URL valid for a few minutes
 */
export async function getScreenshotUrl(path) {
  if (!path) return null

  const { data, error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .createSignedUrl(path, SCREENSHOT_URL_TTL)

  if (error) throw fail(error)
  return data?.signedUrl ?? null
}

/**
 * Best-effort object removal. Callers treat a failure as harmless: the row no
 * longer references the key, so the object is unreachable anyway.
 *
 * @param {string|null|undefined} path
 * @returns {Promise<void>}
 */
export async function deleteScreenshot(path) {
  if (!path) return
  try {
    await supabase.storage.from(SCREENSHOT_BUCKET).remove([path])
  } catch {
    /* orphaned object, harmless */
  }
}
