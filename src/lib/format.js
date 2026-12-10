/** Join class names, skipping falsy entries. */
export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

/** 3 -> "3h", 3.5 -> "3.5h", null -> "0h" */
export function formatHours(value) {
  const n = Number(value) || 0
  return `${Number.isInteger(n) ? n : n.toFixed(1)}h`
}

/** ISO string -> "10 Dec 2026" */
export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
