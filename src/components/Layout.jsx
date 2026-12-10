import { Link, NavLink, Outlet } from 'react-router-dom'
import { DEMO_USER, REPO_URL } from '../constants'
import { cx } from '../lib/format'
import { resetDemoData } from '../lib/api'
import { useState } from 'react'

const NAV = [
  { to: '/', label: 'My use cases', end: true },
  { to: '/review', label: 'Review', manager: true },
  { to: '/dashboard', label: 'Dashboard', manager: true },
]

function ResetDemoButton() {
  const [busy, setBusy] = useState(false)

  async function handleClick() {
    setBusy(true)
    await resetDemoData()
    window.location.reload()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="underline decoration-slate-300 underline-offset-2 transition hover:text-slate-900 hover:decoration-slate-400 disabled:opacity-50"
    >
      {busy ? 'Resetting…' : 'Reset demo data'}
    </button>
  )
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-[11px] font-bold tracking-tight text-white">
              AI
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              Use-Case Tracker
            </span>
          </Link>

          <nav className="flex items-center gap-1 text-sm">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'rounded-lg px-3 py-1.5 font-medium transition',
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )
                }
              >
                {item.label}
                {item.manager ? (
                  <span
                    className="ml-1.5 align-middle text-[10px] font-semibold uppercase tracking-wide opacity-60"
                    aria-label="manager view"
                  >
                    mgr
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline">Viewing as</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
              {DEMO_USER.full_name}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Demo data only. Sign-in, roles and the database come in the next
            phase.
          </p>
          <div className="flex items-center gap-4">
            <ResetDemoButton />
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 transition hover:text-slate-900"
            >
              GitHub repository
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
