import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listDepartments } from '../lib/api'
import { useAuth } from '../lib/auth'
import AuthShell from '../components/AuthShell'
import { Field } from '../components/Field'
import { ErrorNotice } from '../components/states'
import { buttonPrimary, buttonSecondary, card, input } from '../components/ui'

export default function Onboarding() {
  const { profile, setDepartment } = useAuth()
  const navigate = useNavigate()

  const [departments, setDepartments] = useState([])
  const [departmentId, setDepartmentId] = useState(profile?.department_id ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    listDepartments()
      .then((list) => {
        if (!alive) return
        setDepartments(list)
        setDepartmentId((current) => current || profile?.department_id || '')
      })
      .catch((err) => {
        if (alive) setError(err.message)
      })
    return () => {
      alive = false
    }
  }, [profile?.department_id])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const result = await setDepartment(departmentId)
    setBusy(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <AuthShell>
      <div className={`${card} p-6`}>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          One more thing
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Which department are you in? It helps the manager read the dashboard by
          department.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Asked after sign-up because the sign-up form has no session yet and
          cannot read the department list.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <ErrorNotice message={error} />

          <Field label="Department" htmlFor="department">
            <select
              id="department"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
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

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy || !departmentId}
              className={buttonPrimary}
            >
              {busy ? 'Saving…' : 'Save and continue'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className={buttonSecondary}
            >
              Skip for now
            </button>
          </div>
        </form>
      </div>
    </AuthShell>
  )
}
