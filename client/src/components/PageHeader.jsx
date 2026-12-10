/*
 * Page title row used by every page (see "My Requests" + "+ New request" in
 * SRS Figure 3.10). Pass an optional `action` element for the right-hand side.
 */
export default function PageHeader({ title, action = null }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
      {action}
    </div>
  )
}