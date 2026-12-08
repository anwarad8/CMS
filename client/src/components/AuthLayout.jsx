import { Link } from 'react-router-dom';

/**
 * Shared responsive layout for Login and Register pages.
 * - Mobile/tablet (< lg): centered card with compact header
 * - Desktop (lg+): 50/50 split with Campus Maintenance System branding panel on the left
 */
export function AuthLayout({
  title,
  subtitle,
  footerText,
  footerLinkText,
  footerLinkTo,
  children,
}) {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 lg:grid lg:grid-cols-2">
      {/* Left branding panel (desktop only) */}
      <aside className="hidden lg:flex lg:flex-col lg:justify-between bg-gradient-to-br from-blue-700 via-indigo-700 to-indigo-900 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-6 w-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"
              />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">Campus Maintenance System</p>
            <p className="text-xs font-medium text-indigo-200">Facility Operations Portal</p>
          </div>
        </div>

        <div className="my-auto max-w-md space-y-8 py-8">
          <div className="space-y-4">
            <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100 ring-1 ring-white/20">
              One Official Channel
            </span>
            <h2 className="text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              Report campus issues fast. Track every fix transparently.
            </h2>
            <p className="text-base leading-relaxed text-indigo-100/90">
              Submit facility problems from dorms, classrooms, and labs in seconds—and follow
              progress from submission to completion.
            </p>
          </div>

          {/* Decorative campus workflow illustration */}
          <div
            aria-hidden="true"
            className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-indigo-100">
                <span>Request Lifecycle</span>
                <span className="rounded bg-emerald-400/20 px-2 py-0.5 text-emerald-200">
                  Live Status
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-white/10 px-2 py-2.5 font-medium">
                  1. Submitted
                </div>
                <div className="rounded-lg bg-white/10 px-2 py-2.5 font-medium">
                  2. Assigned
                </div>
                <div className="rounded-lg bg-white/20 px-2 py-2.5 font-semibold ring-1 ring-white/30">
                  3. Resolved
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-indigo-200/80">
          Student &amp; Staff Portal &bull; Campus Facilities Management
        </p>
      </aside>

      {/* Right form column */}
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-6 lg:px-12">
        <div className="w-full max-w-md space-y-6">
          {/* Compact mobile/tablet brand header */}
          <div className="flex flex-col items-center text-center lg:hidden">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                className="h-6 w-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"
                />
              </svg>
            </div>
            <p className="text-base font-bold tracking-tight text-slate-900">
              Campus Maintenance System
            </p>
            <p className="text-xs text-slate-500">Report and track campus repairs</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 space-y-1.5">
              <h1
                id="auth-heading"
                className="text-2xl font-bold tracking-tight text-slate-900"
              >
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm leading-relaxed text-slate-600">{subtitle}</p>
              )}
            </div>

            {children}

            <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              {footerText}{' '}
              <Link
                to={footerLinkTo}
                className="font-semibold text-indigo-600 underline-offset-4 hover:text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 rounded"
              >
                {footerLinkText}
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
