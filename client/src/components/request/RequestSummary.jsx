import { Button } from '../ui/Button';
import { REQUEST_FIELD_LABELS, REQUEST_FIELD_ORDER } from '../../validation/requestSchemas';

/**
 * Local placeholder result shown after the form passes validation.
 * Nothing is sent to the server. T-12 replaces this with the real
 * confirmation that shows the generated request ID.
 */
export function RequestSummary({ values, onEdit, onNewRequest }) {
  return (
    <section
      aria-labelledby="request-summary-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div
        role="status"
        className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
      >
        <h2 id="request-summary-heading" className="font-semibold">
          Your request details are complete.
        </h2>
        <p>This is a preview only. Your request has not been sent yet.</p>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {REQUEST_FIELD_ORDER.filter((field) =>
          field === 'photo' ? values.photo?.length > 0 : Boolean(values[field])
        ).map((field) => (
          <div
            key={field}
            className={field === 'description' ? 'sm:col-span-2' : undefined}
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
              {REQUEST_FIELD_LABELS[field]}
            </dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">
              {field === 'photo' ? values.photo[0]?.name : values[field]}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
        <Button variant="secondary" onClick={onEdit}>
          Back to form
        </Button>
        <Button variant="primary" onClick={onNewRequest}>
          Start a new request
        </Button>
      </div>
    </section>
  );
}
