import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  createUseCase,
  deleteScreenshot,
  getScreenshotUrl,
  getUseCase,
  listDepartments,
  setScreenshotPath,
  updateUseCase,
  uploadScreenshot,
} from '../lib/api'
import { AI_TOOLS } from '../constants'
import { useAuth } from '../lib/auth'
import { Field } from '../components/Field'
import { ScreenshotField } from '../components/ScreenshotField'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorNotice } from '../components/states'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
} from '../components/ui'

const EMPTY = {
  title: '',
  problem: '',
  ai_tool: 'ChatGPT',
  department_id: '',
  hours_saved_per_week: '0',
}

export default function UseCaseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const { profile } = useAuth()

  const [form, setForm] = useState(EMPTY)
  const [departments, setDepartments] = useState([])
  const [existing, setExisting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')

  const [screenshotFile, setScreenshotFile] = useState(null)
  const [existingScreenshotUrl, setExistingScreenshotUrl] = useState(null)
  const [removeScreenshot, setRemoveScreenshot] = useState(false)
  const [screenshotError, setScreenshotError] = useState('')

  // Set when a create succeeded but its upload did not. Held in local state so
  // clearing the history entry below does not hide the message.
  const [notice, setNotice] = useState(() => location.state?.notice ?? '')

  // Route changes between /use-cases/new and /:id/edit reuse this component,
  // so pick the notice up from location as well as from the initial state.
  useEffect(() => {
    if (location.state?.notice) {
      setNotice(location.state.notice)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    let alive = true

    async function init() {
      try {
        const list = await listDepartments()
        if (!alive) return
        setDepartments(list)

        if (isEdit) {
          const row = await getUseCase(id)
          if (!alive) return
          setExisting(row)
          setForm({
            title: row.title,
            problem: row.problem,
            ai_tool: row.ai_tool,
            department_id: row.department_id ?? '',
            hours_saved_per_week: String(row.hours_saved_per_week ?? 0),
          })

          if (row.screenshot_path) {
            try {
              const url = await getScreenshotUrl(row.screenshot_path)
              if (alive) setExistingScreenshotUrl(url)
            } catch {
              /* the image is optional; the rest of the form still works */
            }
          }
        } else {
          setForm({
            ...EMPTY,
            department_id: profile?.department_id ?? '',
          })
        }
      } catch (err) {
        if (alive) setError(err.message)
      } finally {
        if (alive) setLoading(false)
      }
    }

    init()
    return () => {
      alive = false
    }
  }, [id, isEdit, profile?.department_id])

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
  }

  function validate() {
    const next = {}
    if (!form.title.trim()) next.title = 'Give the use case a title.'
    if (!form.problem.trim()) next.problem = 'Describe the problem it solves.'

    const hours = Number(form.hours_saved_per_week)
    if (Number.isNaN(hours) || hours < 0) {
      next.hours_saved_per_week = 'Hours must be 0 or more.'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  function chooseScreenshot(file) {
    setScreenshotFile(file)
    setRemoveScreenshot(false)
    setScreenshotError('')
  }

  function clearScreenshot() {
    setScreenshotFile(null)
    setRemoveScreenshot(true)
    setExistingScreenshotUrl(null)
    setScreenshotError('')
  }

  /**
   * Uploads, replaces or clears the image once the row exists. Storage needs an
   * owned row before a policy allows the write, which is why this runs after
   * the insert. A failure here never loses the written content.
   */
  async function applyScreenshot(useCaseId, currentPath) {
    if (screenshotFile) {
      const nextPath = await uploadScreenshot(screenshotFile, useCaseId)
      await setScreenshotPath(useCaseId, nextPath)
      if (currentPath) await deleteScreenshot(currentPath)
      return
    }

    if (removeScreenshot && currentPath) {
      await setScreenshotPath(useCaseId, null)
      await deleteScreenshot(currentPath)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        title: form.title,
        problem: form.problem,
        ai_tool: form.ai_tool,
        department_id: form.department_id,
        hours_saved_per_week: Number(form.hours_saved_per_week) || 0,
      }

      if (isEdit) {
        await updateUseCase(id, payload)
        await applyScreenshot(id, existing?.screenshot_path ?? null)
        navigate('/')
        return
      }

      const created = await createUseCase(payload)
      try {
        await applyScreenshot(created.id, null)
      } catch (err) {
        // The row exists now. Send the author to the edit page rather than
        // letting a second submit insert a duplicate.
        navigate(`/use-cases/${created.id}/edit`, {
          state: {
            notice: `${err.message} The use case is saved — attach the screenshot again from here.`,
          },
        })
        return
      }
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className={`${card} p-8`}>
        <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 space-y-4">
          <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-9 w-2/3 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    )
  }

  // An edit link for a row the user cannot see (deleted, or someone else's).
  // RLS returns nothing, so there is no form to fill in.
  if (isEdit && !existing && error) {
    return (
      <div className="space-y-6">
        <Link
          to="/"
          className="text-xs font-medium text-slate-500 transition hover:text-slate-900"
        >
          ← Back to my use cases
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Edit use case
        </h1>
        <EmptyState
          title="That use case isn’t available"
          description="It may have been deleted, or it belongs to someone else."
          action={
            <Link to="/" className={buttonPrimary}>
              Back to my use cases
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="text-xs font-medium text-slate-500 transition hover:text-slate-900"
        >
          ← Back to my use cases
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          {isEdit ? 'Edit use case' : 'New use case'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isEdit
            ? 'Update what you wrote. Status and comment stay with your manager.'
            : 'Describe one way you use AI at work. New entries start as Idea.'}
        </p>
      </div>

      {isEdit && existing ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Current status
          </span>
          <StatusBadge status={existing.status} />
          {existing.manager_comment ? (
            <span className="text-xs">
              Manager: {existing.manager_comment}
            </span>
          ) : (
            <span className="text-xs text-slate-400">No manager comment yet</span>
          )}
        </div>
      ) : null}

      {notice ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {notice}
        </div>
      ) : null}

      <ErrorNotice message={error} />

      <form onSubmit={handleSubmit} noValidate className={`${card} p-5 sm:p-6`}>
        <div className="space-y-5">
          <Field
            label="Title"
            htmlFor="title"
            required
            error={errors.title}
            hint="Short and specific, e.g. “Drafting RFP answers”."
          >
            <input
              id="title"
              name="title"
              type="text"
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="What did you use AI for?"
              className={input}
              maxLength={120}
            />
          </Field>

          <Field
            label="Problem it solves"
            htmlFor="problem"
            required
            error={errors.problem}
            hint="What was slow, manual or repetitive before?"
          >
            <textarea
              id="problem"
              name="problem"
              rows={5}
              value={form.problem}
              onChange={(event) => setField('problem', event.target.value)}
              placeholder="Before, this took half a day each week…"
              className={`${input} resize-y`}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="AI tool used" htmlFor="ai_tool">
              <select
                id="ai_tool"
                name="ai_tool"
                value={form.ai_tool}
                onChange={(event) => setField('ai_tool', event.target.value)}
                className={input}
              >
                {AI_TOOLS.map((tool) => (
                  <option key={tool} value={tool}>
                    {tool}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Department" htmlFor="department_id">
              <select
                id="department_id"
                name="department_id"
                value={form.department_id}
                onChange={(event) =>
                  setField('department_id', event.target.value)
                }
                className={input}
              >
                <option value="">No department</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="sm:max-w-xs">
            <Field
              label="Hours saved per week"
              htmlFor="hours_saved_per_week"
              error={errors.hours_saved_per_week}
              hint="Your honest estimate. Only approved entries count."
            >
              <input
                id="hours_saved_per_week"
                name="hours_saved_per_week"
                type="number"
                min="0"
                step="0.5"
                value={form.hours_saved_per_week}
                onChange={(event) =>
                  setField('hours_saved_per_week', event.target.value)
                }
                className={`${input} tabular`}
              />
            </Field>
          </div>

          <ScreenshotField
            file={screenshotFile}
            existingUrl={existingScreenshotUrl}
            onSelect={chooseScreenshot}
            onRemove={clearScreenshot}
            onError={setScreenshotError}
            error={screenshotError}
            disabled={saving}
          />
        </div>

        <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
          <button type="submit" disabled={saving} className={buttonPrimary}>
            {saving
              ? 'Saving…'
              : isEdit
                ? 'Save changes'
                : 'Create use case'}
          </button>
          <Link to="/" className={buttonSecondary}>
            Cancel
          </Link>
          {!isEdit ? (
            <span className="ml-auto text-xs text-slate-400">
              Saved as <strong className="font-semibold text-slate-600">Idea</strong>
            </span>
          ) : null}
        </div>
      </form>
    </div>
  )
}
