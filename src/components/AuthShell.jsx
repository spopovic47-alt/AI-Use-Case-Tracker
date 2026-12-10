import Footer from './Footer'

/** Centred shell used by login, sign-up and the department step. */
export default function AuthShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="grid flex-1 place-items-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-[11px] font-bold tracking-tight text-white">
              AI
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              Use-Case Tracker
            </span>
          </div>
          {children}
        </div>
      </div>
      <Footer />
    </div>
  )
}
