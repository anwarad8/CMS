/*
 * Marks a part of a page that a later Sprint 1 task will build.
 * Delete the usage (not the page) when the real content arrives.
 */
export default function ComingSoon({ task, children }) {
  return (
    <div
      role="note"
      className="rounded-md border border-dashed border-line bg-surface p-4 text-sm text-muted"
    >
      <p className="font-semibold text-ink">Placeholder{task ? ` (${task})` : ''}</p>
      {children && <p className="mt-1">{children}</p>}
    </div>
  )
}