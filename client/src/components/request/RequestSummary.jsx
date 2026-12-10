import { Button } from '../ui/Button';
import { REQUEST_FIELD_LABELS } from '../../validation/requestSchemas';

/**
 * Confirmation shown after the server creates a request.
 */
export function RequestSummary({ values, requestId, onNewRequest }) {
  const summaryFields = ['title', 'description', 'category', 'building', 'floor', 'room'];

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
          Your request was submitted.
        </h2>
        <p>Save this request ID so you can refer to your submission.</p>
        <p className="mt-2 text-lg font-bold">{requestId}</p>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {summaryFields.filter((field) => Boolean(values[field])).map((field) => (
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

      {values.photo?.length > 0 && (
        <p className="mt-4 text-sm text-slate-600">
          The selected photo ({values.photo[0]?.name}) was not uploaded.
        </p>
      )}

      <div className="mt-8 flex justify-end">
        <Button variant="primary" onClick={onNewRequest}>
          Start a new request
        </Button>
      </div>
    </section>
  );
}
