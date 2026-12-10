import { REPO_URL } from '../constants'

/** Shared footer, so every page carries the repository link. */
export default function Footer() {
  return (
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
  )
}
