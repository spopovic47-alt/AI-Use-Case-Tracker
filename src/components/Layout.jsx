import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { REPO_URL } from '../constants'
import { cx } from '../lib/format'
import { useAuth } from '../lib/auth'
import { buttonGhost } from './ui'

function navItems(isManager) {
  const items = [{ to: '/', label: 'My use cases', end: true }]
  if (isManager) {
    items.push({ to: '/review', label: 'Review' })
    items.push({ to: '/dashboard', label: 'Dashboard' })
  }
  return items
}

export default function Layout() {
  const { profile, isManager, signOut } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    await signOut()
    navigate('/login', { replace: true })
  }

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
            {navItems(isManager).map((item) => (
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
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-medium text-slate-900">
                {profile ? profile.full_name : '…'}
              </p>
              <p className="text-[11px] text-slate-500">
                {profile
                  ? `${profile.role === 'manager' ? 'Manager' : 'Employee'}${
                      profile.department ? ` · ${profile.department}` : ''
                    }`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className={buttonGhost}
            >
              {signingOut ? 'Signing out…' : 'Log out'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>AI Use-Case Tracker · internal tool for logging AI use at work.</p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 transition hover:text-slate-900"
          >
            GitHub repository
          </a>
        </div>
      </footer>
    </div>
  )
}
