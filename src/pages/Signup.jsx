import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import AuthShell from '../components/AuthShell'
import { Field } from '../components/Field'
import { ErrorNotice } from '../components/states'
import { buttonPrimary, card, input } from '../components/ui'

export default function Signup() {
  const { user, loading, signUp } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmSent, setConfirmSent] = useState(false)

  if (!loading && user && !confirmSent) {
    return <Navigate to="/onboarding" replace />
  }

  function validate() {
    const next = {}
    if (!fullName.trim()) next.fullName = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (password.length < 8) next.password = 'Use at least 8 characters.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!validate()) return

    setBusy(true)
    const result = await signUp({ email, password, fullName })
    setBusy(false)

    if (result.error) {
      setError(result.error)
      return
    }
    if (result.needsConfirmation) {
      setConfirmSent(true)
      return
    }
    navigate('/onboarding', { replace: true })
  }

  if (confirmSent) {
    return (
      <AuthShell>
        <div className={`${card} p-6`}>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Check your email
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            We sent a confirmation link to <strong>{email}</strong>. Follow it,
            then log in.
          </p>
          <Link to="/login" className={`${buttonPrimary} mt-5 w-full`}>
            Go to login
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <div className={`${card} p-6`}>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Every new account starts as an employee. A manager can review what you
          submit, but only you can edit it.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <ErrorNotice message={error} />

          <Field label="Full name" htmlFor="fullName" required error={errors.fullName}>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value)
                setErrors((current) => ({ ...current, fullName: undefined }))
              }}
              className={input}
              placeholder="Ana Popović"
            />
          </Field>

          <Field label="Email" htmlFor="email" required error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setErrors((current) => ({ ...current, email: undefined }))
              }}
              className={input}
              placeholder="you@company.com"
            />
          </Field>

          <Field
            label="Password"
            htmlFor="password"
            required
            error={errors.password}
            hint="At least 8 characters."
          >
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors((current) => ({ ...current, password: undefined }))
              }}
              className={input}
              placeholder="••••••••"
            />
          </Field>

          <button type="submit" disabled={busy} className={`${buttonPrimary} w-full`}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-sm text-slate-500">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-slate-900 underline underline-offset-2"
          >
            Log in
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
