import { useEffect, useState } from 'react'
import { getDashboard } from '../lib/api'
import StatusBadge from '../components/StatusBadge'
import { ErrorNotice } from '../components/states'
import { card } from '../components/ui'
import { formatHours } from '../lib/format'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    getDashboard()
      .then((result) => {
        if (alive) setData(result)
      })
      .catch((err) => {
        if (alive) setError(err.message)
      })
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Saved hours count only use cases with status{' '}
          <span className="font-medium text-slate-700">In use</span>. Ideas,
          testing entries and rejected ones are visible below but never counted.
        </p>
      </div>

      <ErrorNotice message={error} />

      {!data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className={`${card} p-5`}>
              <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
              <div className="mt-4 h-8 w-16 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Hours saved per week"
              value={formatHours(data.totalHoursInUse)}
              note={`${data.inUseCount} ${
                data.inUseCount === 1 ? 'use case' : 'use cases'
              } in use`}
              emphasis
            />
            <StatCard
              label="Use cases logged"
              value={String(data.totalUseCases)}
              note="all statuses"
            />
            <StatCard
              label="Departments covered"
              value={String(data.departmentCount)}
              note="with at least one entry"
            />
            <StatCard
              label="Waiting for review"
              value={String(
                data.countByStatus.find((entry) => entry.status === 'Idea')
                  ?.count ?? 0,
              )}
              note="status Idea"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel
              title="Use cases by status"
              description="How the pipeline is distributed right now."
            >
              <ul className="divide-y divide-slate-100">
                {data.countByStatus.map((entry) => (
                  <li
                    key={entry.status}
                    className="flex items-center justify-between py-2.5"
                  >
                    <StatusBadge status={entry.status} />
                    <span className="tabular text-sm font-semibold text-slate-900">
                      {entry.count}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel
              title="Hours saved per week by department"
              description="In-use entries only, so the totals match the headline number."
            >
              {data.hoursByDepartment.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No approved use cases yet.
                </p>
              ) : (
                <BarList
                  items={data.hoursByDepartment.map((entry) => ({
                    label: entry.department,
                    value: entry.hours,
                    display: formatHours(entry.hours),
                  }))}
                />
              )}
            </Panel>

            <Panel
              title="Most used AI tools"
              description="Number of use cases mentioning each tool."
            >
              {data.toolUsage.length === 0 ? (
                <p className="text-sm text-slate-500">No data yet.</p>
              ) : (
                <BarList
                  items={data.toolUsage.map((entry) => ({
                    label: entry.tool,
                    value: entry.count,
                    display: String(entry.count),
                  }))}
                  tone="slate"
                />
              )}
            </Panel>

            <Panel
              title="Where the hours come from"
              description="Only departments with approved entries appear."
            >
              {data.hoursByDepartment.length === 0 ? (
                <p className="text-sm text-slate-500">No approved hours yet.</p>
              ) : (
                <ol className="space-y-2.5">
                  {data.hoursByDepartment.map((entry, index) => (
                    <li
                      key={entry.departmentId}
                      className="flex items-baseline gap-3 text-sm"
                    >
                      <span className="w-4 text-xs font-semibold text-slate-400">
                        {index + 1}
                      </span>
                      <span className="flex-1 text-slate-700">
                        {entry.department}
                      </span>
                      <span className="tabular font-semibold text-slate-900">
                        {formatHours(entry.hours)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </div>

          <p className="text-xs text-slate-400">
            Numbers are computed from the use-case records on every load. Charts
            are optional in the spec; plain numbers and bars are enough.
          </p>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, note, emphasis }) {
  return (
    <div className={`${card} p-5`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p
        className={`tabular mt-2 text-3xl font-semibold tracking-tight ${
          emphasis ? 'text-emerald-700' : 'text-slate-900'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  )
}

function Panel({ title, description, children }) {
  return (
    <section className={`${card} p-5`}>
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  )
}

function BarList({ items, tone = 'indigo' }) {
  const max = Math.max(...items.map((item) => item.value), 0) || 1
  const barClass = tone === 'slate' ? 'bg-slate-300' : 'bg-slate-800'

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-slate-700">{item.label}</span>
            <span className="tabular font-semibold text-slate-900">
              {item.display}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${barClass}`}
              style={{ width: `${Math.max((item.value / max) * 100, 4)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
