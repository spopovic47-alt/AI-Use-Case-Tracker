import { errorTextClass, hintClass, labelClass } from './ui'

/**
 * Label + control + hint/error wrapper.
 * Pass the control as children, e.g. <Field label="Title"><input … /></Field>
 */
export function Field({ label, htmlFor, hint, error, required, children }) {
  return (
    <div>
      <label className={labelClass} htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="ml-1 text-rose-500" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p className={errorTextClass}>{error}</p>
      ) : hint ? (
        <p className={hintClass}>{hint}</p>
      ) : null}
    </div>
  )
}
