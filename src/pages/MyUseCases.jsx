import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteUseCase, getScreenshotUrls, listMyUseCases } from '../lib/api'
import { useAuth } from '../lib/auth'
import StatusBadge from '../components/StatusBadge'
import { EmptyState, ErrorNotice, LoadingRows } from '../components/states'
import { buttonDanger, buttonPrimary, card, td, th } from '../components/ui'
import { formatDate, formatHours } from '../lib/format'

export default function MyUseCases() {
  const { user, profile } = useAuth()
  const [rows, setRows] = useState(null)
  const [shots, setShots] = useState(() => new Map())
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    if (!user) return
    try {
      setError('')
      const list = await listMyUseCases(user.id)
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
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  async function handleDelete(row) {
    const confirmed = window.confirm(
      `Delete “${row.title}”? This cannot be undone.`,
    )
    if (!confirmed) return

    setBusyId(row.id)
    try {
      await deleteUseCase(row.id, row.screenshot_path)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const inUseHours = (rows ?? [])
    .filter((row) => row.status === 'In use')
    .reduce((total, row) => total + Number(row.hours_saved_per_week || 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            My use cases
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile ? profile.full_name : 'You'} · only your own entries appear
            here.
          </p>
        </div>
        <Link to="/use-cases/new" className={buttonPrimary}>
          <span aria-hidden="true">+</span> New use case
        </Link>
      </div>

      {profile && !profile.department_id ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Your profile has no department yet.</span>
          <Link
            to="/onboarding"
            className="font-semibold underline underline-offset-2"
          >
            Pick one
          </Link>
        </div>
      ) : null}

      <ErrorNotice message={error} />

      {rows === null ? (
        <div className={card}>
          <LoadingRows />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          title="No use cases yet"
          description="Log the first way you use AI at work. It starts as Idea and your manager reviews it from there."
          action={
            <Link to="/use-cases/new" className={buttonPrimary}>
              Add your first use case
            </Link>
          }
        />
      ) : (
        <div className={card}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-100 px-4 py-3 text-xs text-slate-500">
            <span>
              <strong className="font-semibold text-slate-900">{rows.length}</strong>{' '}
              {rows.length === 1 ? 'use case' : 'use cases'}
            </span>
            <span>
              <strong className="font-semibold text-slate-900">
                {formatHours(inUseHours)}
              </strong>{' '}
              per week in use
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse">
              <thead className="border-b border-slate-200 bg-slate-50/70">
                <tr>
                  <th className={th}>Use case</th>
                  <th className={th}>AI tool</th>
                  <th className={th}>Hours / week</th>
                  <th className={th}>Status</th>
                  <th className={th}>Added</th>
                  <th className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const shot = row.screenshot_path
                    ? shots.get(row.screenshot_path)
                    : null

                  return (
                    <tr key={row.id} className="transition hover:bg-slate-50/60">
                      <td className={td}>
                        {shot ? (
                          <a
                            href={shot}
                            target="_blank"
                            rel="noreferrer"
                            title="Open screenshot full size"
                            className="mb-2 block w-fit"
                          >
                            <img
                              src={shot}
                              alt={`Screenshot for ${row.title}`}
                              loading="lazy"
                              className="h-16 w-24 rounded-md border border-slate-200 object-cover"
                            />
                          </a>
                        ) : null}
                        <p className="font-medium text-slate-900">{row.title}</p>
                        <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">
                          {row.problem}
                        </p>
                        {row.manager_comment ? (
                          <p className="mt-2 max-w-xl rounded-md bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200/70">
                            <span className="font-semibold text-slate-700">
                              Manager:
                            </span>{' '}
                            {row.manager_comment}
                          </p>
                        ) : null}
                      </td>
                      <td className={td}>{row.ai_tool}</td>
                      <td className={`${td} tabular whitespace-nowrap`}>
                        {formatHours(row.hours_saved_per_week)}
                      </td>
                      <td className={td}>
                        <StatusBadge status={row.status} />
                      </td>
                      <td className={`${td} whitespace-nowrap text-xs text-slate-500`}>
                        {formatDate(row.created_at)}
                      </td>
                      <td className={`${td} whitespace-nowrap text-right`}>
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/use-cases/${row.id}/edit`}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            disabled={busyId === row.id}
                            className={buttonDanger}
                          >
                            {busyId === row.id ? 'Deleting…' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500">
        Status and the manager comment are read-only for you. Only a manager can
        change them.
      </p>
    </div>
  )
}
