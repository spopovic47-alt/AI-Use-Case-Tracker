import { Link } from 'react-router-dom'
import { buttonPrimary } from '../components/ui'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        That page doesn’t exist
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        The link may be out of date, or the use case was deleted.
      </p>
      <Link to="/" className={`${buttonPrimary} mt-6`}>
        Back to my use cases
      </Link>
    </div>
  )
}
