import { useCallback, useEffect, useState } from 'react'
import {
  getScreenshotUrls,
  listAllUseCases,
  listDepartments,
  reviewUseCase,
} from '../lib/api'
import { STATUSES } from '../constants'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorNotice, LoadingRows } from '../components/states'
import {
  buttonPrimary,
  buttonSecondary,
  card,
  input,
  td,
  th,
} from '../components/ui'
import { formatDate, formatHours } from '../lib/format'

const ALL = 'all'

export default function Review() {
  const [filters, setFilters] = useState({ status: ALL, department_id: ALL })
  const [departments, setDepartments] = useState([])
  const [rows, setRows] = useState(null)
  const [shots, setShots] = useState(() => new Map())
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

  const [openId, setOpenId] = useState(null)
  const [draft, setDraft] = useState({ status: 'Idea', manager_comment: '' })
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      setError('')
      const list = await listAllUseCases(filters)
      setRows(list)

      // Images are optional: a signing failure hides thumbnails, not the rows.
      const paths = list.map((row) => row.screenshot_path).filter(Boolean)
      if (paths.length === 0) {
        setShots(new Map())
      } else {
        try {
          setShots(await getScreenshotUrls(paths))
        } catch {
          setShots(new Map())
        }
      }
    } catch (err) {
      setError(err.message)
      setRows([])
    }
  }, [filters])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    let alive = true
    listDepartments()
      .then((list) => {
        if (alive) setDepartments(list)
      })
      .catch((err) => {
        if (alive) setError(err.message)
      })
    return () => {
      alive = false
    }
  }, [])

  function openReview(row) {
    setOpenId(row.id)
    setFlash('')
    setDraft({
      status: row.status,
      manager_comment: row.manager_comment ?? '',
    })
  }

  async function saveReview(event) {
    event.preventDefault()
    if (!openId) return

    setSaving(true)
    setError('')
    try {
      await reviewUseCase(openId, draft)
      setOpenId(null)
      setFlash('Review saved.')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const isFiltered = filters.status !== ALL || filters.department_id !== ALL

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Review use cases
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Every submission from every employee. You can change the status and
          leave one short comment — the author's words stay untouched.
        </p>
      </div>

      <div className={`${card} flex flex-wrap items-end gap-4 px-4 py-3`}>
        <div>
          <label
            htmlFor="filter-status"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Status
          </label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({ ...current, status: event.target.value }))
            }
            className={`${input} mt-1 min-w-40`}
          >
            <option value={ALL}>All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-department"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Department
          </label>
          <select
            id="filter-department"
            value={filters.department_id}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                department_id: event.target.value,
              }))
            }
            className={`${input} mt-1 min-w-40`}
          >
            <option value={ALL}>All departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {isFiltered ? (
          <button
            type="button"
            onClick={() => setFilters({ status: ALL, department_id: ALL })}
            className={buttonSecondary}
          >
            Clear filters
          </button>
        ) : null}

        <p className="ml-auto self-center text-xs text-slate-500">
          {rows === null ? 'Loading…' : `${rows.length} shown`}
        </p>
      </div>

      <ErrorNotice message={error} />

      {flash ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {flash}
        </div>
      ) : null}

      {rows === null ? (
        <div className={card}>
          <LoadingRows rows={5} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="Nothing matches those filters"
          description="Try a different status or department, or clear the filters."
          action={
            <button
              type="button"
              onClick={() => setFilters({ status: ALL, department_id: ALL })}
              className={buttonSecondary}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className={card}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead className="border-b border-slate-200 bg-slate-50/70">
                <tr>
                  <th className={th}>Use case</th>
                  <th className={th}>Author</th>
                  <th className={th}>Department</th>
                  <th className={th}>Tool</th>
                  <th className={th}>Hours</th>
                  <th className={th}>Status</th>
                  <th className={th}>
                    <span className="sr-only">Review</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <RowGroup
                    key={row.id}
                    row={row}
                    shotUrl={
                      row.screenshot_path
                        ? shots.get(row.screenshot_path) ?? null
                        : null
                    }
                    isOpen={openId === row.id}
                    draft={draft}
                    setDraft={setDraft}
                    saving={saving}
                    onOpen={() => openReview(row)}
                    onClose={() => setOpenId(null)}
                    onSubmit={saveReview}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function RowGroup({
  row,
  shotUrl,
  isOpen,
  draft,
  setDraft,
  saving,
  onOpen,
  onClose,
  onSubmit,
}) {
  return (
    <>
      <tr className={isOpen ? 'bg-slate-50/70' : 'transition hover:bg-slate-50/60'}>
        <td className={td}>
          <p className="font-medium text-slate-900">{row.title}</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {row.problem}
          </p>
          {row.manager_comment ? (
            <p className="mt-2 max-w-md text-xs text-slate-500">
              <span className="font-semibold text-slate-600">Comment:</span>{' '}
              {row.manager_comment}
            </p>
          ) : null}
        </td>
        <td className={`${td} whitespace-nowrap`}>
          {row.author ? row.author.full_name : 'Unknown'}
        </td>
        <td className={`${td} whitespace-nowrap`}>{row.department ?? '—'}</td>
        <td className={`${td} whitespace-nowrap`}>{row.ai_tool}</td>
        <td className={`${td} tabular whitespace-nowrap`}>
          {formatHours(row.hours_saved_per_week)}
        </td>
        <td className={`${td} whitespace-nowrap`}>
          <StatusBadge status={row.status} />
          <p className="mt-1 text-[11px] text-slate-400">
            {formatDate(row.created_at)}
          </p>
        </td>
        <td className={`${td} whitespace-nowrap text-right`}>
          <button
            type="button"
            onClick={isOpen ? onClose : onOpen}
            className={isOpen ? buttonSecondary : buttonPrimary}
          >
            {isOpen ? 'Close' : 'Review'}
          </button>
        </td>
      </tr>

      {isOpen ? (
        <tr className="bg-slate-50">
          <td colSpan={7} className="px-4 py-4">
            {shotUrl ? (
              <div className="mb-4 flex flex-wrap items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
                <a
                  href={shotUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0"
                >
                  <img
                    src={shotUrl}
                    alt={`Screenshot for ${row.title}`}
                    loading="lazy"
                    className="h-24 w-36 rounded-md border border-slate-200 object-cover"
                  />
                </a>
                <div className="text-xs text-slate-500">
                  <p className="font-semibold text-slate-700">Screenshot</p>
                  <a
                    href={shotUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block font-medium text-slate-600 underline underline-offset-2 hover:text-slate-900"
                  >
                    Open full size
                  </a>
                </div>
              </div>
            ) : null}
            <form
              onSubmit={onSubmit}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                <div>
                  <label
                    htmlFor={`status-${row.id}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Status
                  </label>
                  <select
                    id={`status-${row.id}`}
                    value={draft.status}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        status: event.target.value,
                      }))
                    }
                    className={`${input} mt-1`}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`comment-${row.id}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Manager comment
                  </label>
                  <textarea
                    id={`comment-${row.id}`}
                    rows={2}
                    value={draft.manager_comment}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        manager_comment: event.target.value,
                      }))
                    }
                    placeholder="Short note the employee will see."
                    className={`${input} mt-1 resize-y`}
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <button type="submit" disabled={saving} className={buttonPrimary}>
                  {saving ? 'Saving…' : 'Save review'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className={buttonSecondary}
                >
                  Cancel
                </button>
                <span className="ml-auto text-xs text-slate-400">
                  Only status and comment are writable here.
                </span>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </>
  )
}
