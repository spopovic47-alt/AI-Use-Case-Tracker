import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { FullPageSpinner } from './states'

/** Redirects to the login page when there is no session. */
export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageSpinner />
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return children
}

/**
 * Manager-only routes. The redirect here is a convenience, not a security
 * boundary: the database refuses a non-manager's writes regardless.
 */
export function RequireManager({ children }) {
  const { user, profile, isManager, loading } = useAuth()

  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace />
  if (!profile) return <FullPageSpinner />
  if (!isManager) return <Navigate to="/" replace />
  return children
}
