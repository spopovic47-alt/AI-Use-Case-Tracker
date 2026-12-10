import { STATUS_BADGE } from '../constants'
import { cx } from '../lib/format'

export default function StatusBadge({ status }) {
  return (
    <span
      className={cx(
        'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        STATUS_BADGE[status] ?? 'bg-slate-100 text-slate-700 ring-slate-200',
      )}
    >
      {status}
    </span>
  )
}
