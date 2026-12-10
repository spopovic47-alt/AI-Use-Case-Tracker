import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { DEMO_MANAGER } from '../constants'
import { Field } from '../components/Field'
import AuthShell from '../components/AuthShell'
import { ErrorNotice } from '../components/states'
import { buttonPrimary, card, input } from '../components/ui'

export default function Login() {
  const { user, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    setBusy(true)
    const result = await signIn(email, password)
    setBusy(false)

    if (result.error) {
      setError(result.error)
      return
    }

    const from = location.state?.from
    navigate(from && from !== '/login' ? from : '/', { replace: true })
  }

  return (
    <AuthShell>
      <div className={`${card} p-6`}>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Log in
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track how AI saves time at work, and review what your team submits.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <ErrorNotice message={error} />

            <Field label="Email" htmlFor="email" required>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={input}
                placeholder="you@company.com"
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={input}
                placeholder="••••••••"
              />
            </Field>

            <button type="submit" disabled={busy} className={`${buttonPrimary} w-full`}>
              {busy ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Demo manager account
            </p>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex gap-2">
                <dt className="w-16 shrink-0 text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900 select-all">
                  {DEMO_MANAGER.email}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-16 shrink-0 text-slate-500">Password</dt>
                <dd className="font-medium text-slate-900 select-all">
                  {DEMO_MANAGER.password}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-slate-500">
              Use it to check the manager views. Create your own account with
              sign-up to see the employee side.
            </p>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            No account yet?{' '}
            <Link
              to="/signup"
              className="font-medium text-slate-900 underline underline-offset-2"
            >
              Sign up
            </Link>
          </p>
        </div>
    </AuthShell>
  )
}
