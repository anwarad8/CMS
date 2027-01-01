const STATUS_STYLES = {
  Submitted: 'bg-status-submitted/15 text-status-submitted border-status-submitted/30',
  Assigned: 'bg-status-assigned/15 text-status-assigned border-status-assigned/30',
  'In Progress': 'bg-status-progress/15 text-status-progress border-status-progress/30',
  Completed: 'bg-status-completed/15 text-status-completed border-status-completed/30',
  Rejected: 'bg-red-50 text-red-800 border-red-200',
  Cancelled: 'bg-slate-100 text-slate-700 border-slate-300',
};

export function RequestStatusBadge({ status }) {
  const styleClass =
    STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-300';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styleClass}`}
    >
      {status}
    </span>
  );
}
