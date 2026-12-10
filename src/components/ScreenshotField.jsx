import { useEffect, useId, useMemo } from 'react'
import { SCREENSHOT_MAX_BYTES, SCREENSHOT_TYPES } from '../constants'
import {
  buttonGhost,
  buttonSecondary,
  errorTextClass,
  hintClass,
  labelClass,
} from './ui'

/**
 * One optional image. Presentational only: the parent owns the File and the
 * signed URL of any image already saved.
 *
 * @param {{
 *   file: File|null,
 *   existingUrl: string|null,
 *   onSelect: (file: File) => void,
 *   onRemove: () => void,
 *   onError: (message: string) => void,
 *   error?: string,
 *   disabled?: boolean,
 * }} props
 */
export function ScreenshotField({
  file,
  existingUrl,
  onSelect,
  onRemove,
  onError,
  error,
  disabled = false,
}) {
  const inputId = useId()

  // A local preview for the freshly picked file, revoked when it changes.
  const objectUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  )

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [objectUrl])

  const preview = objectUrl ?? existingUrl ?? null

  function choose(event) {
    const chosen = event.target.files?.[0]
    // Reset so picking the same file again still fires a change event.
    event.target.value = ''
    if (!chosen) return

    if (!SCREENSHOT_TYPES.includes(chosen.type)) {
      onError('Use a PNG, JPEG or WebP image.')
      return
    }
    if (chosen.size > SCREENSHOT_MAX_BYTES) {
      onError('That image is over 2 MB. Choose a smaller file.')
      return
    }

    onError('')
    onSelect(chosen)
  }

  return (
    <div>
      <p className={labelClass}>
        Screenshot{' '}
        <span className="font-normal text-slate-400">(optional)</span>
      </p>

      <input
        id={inputId}
        type="file"
        accept={SCREENSHOT_TYPES.join(',')}
        onChange={choose}
        disabled={disabled}
        className="sr-only"
      />

      <div className="mt-1.5">
        {preview ? (
          <div className="flex flex-wrap items-start gap-3">
            <img
              src={preview}
              alt="Screenshot preview"
              className="h-28 w-44 rounded-lg border border-slate-200 object-cover"
            />
            <div className="flex flex-col items-start gap-1">
              <label
                htmlFor={inputId}
                className={`${buttonSecondary} ${
                  disabled ? 'pointer-events-none opacity-50' : 'cursor-pointer'
                }`}
              >
                Replace image
              </label>
              <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                className={buttonGhost}
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center transition hover:border-slate-400 hover:bg-slate-50 ${
              disabled ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            <span className="text-sm font-medium text-slate-700">
              Choose an image
            </span>
            <span className="mt-1 text-xs text-slate-500">
              PNG, JPEG or WebP · up to 2 MB
            </span>
          </label>
        )}
      </div>

      {error ? (
        <p className={errorTextClass}>{error}</p>
      ) : (
        <p className={hintClass}>
          One shot of the result, if it helps your manager understand it.
        </p>
      )}
    </div>
  )
}
