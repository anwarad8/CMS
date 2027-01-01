import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { formatFileSize } from '../../utils/formatters';
import { RequestStatusBadge } from './RequestStatusBadge';
import { REQUEST_FIELD_LABELS } from '../../validation/requestSchemas';

/**
 * Confirmation shown after the server creates a request.
 */
export function RequestSummary({ values, request, requestId, onNewRequest }) {
  const summaryFields = [
    'title',
    'description',
    'category',
    'campusArea',
    'building',
    'floor',
    'room',
  ];

  const displayId = request?.requestId || requestId;
  const detailId = request?.id;
  const uploadedPhoto = request?.photo;

  return (
    <section
      aria-labelledby="request-summary-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div
        role="status"
        className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="request-summary-heading" className="font-semibold">
            Your request was submitted.
          </h2>
          <RequestStatusBadge status={request?.status || 'Submitted'} />
        </div>
        <p className="mt-1">Save this request ID so you can refer to your submission.</p>
        <p className="mt-2 font-mono text-lg font-bold">{displayId}</p>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {summaryFields
          .filter((field) => Boolean(values[field]))
          .map((field) => (
            <div
              key={field}
              className={field === 'description' ? 'sm:col-span-2' : undefined}
            >
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">
                {REQUEST_FIELD_LABELS[field]}
              </dt>
              <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">
                {values[field]}
              </dd>
            </div>
          ))}
      </dl>

      {uploadedPhoto && (
        <div className="mt-5 rounded-lg border border-line bg-surface px-4 py-3 text-sm">
          <p className="font-medium text-ink">Attached photo uploaded</p>
          <p className="mt-0.5 text-xs text-muted">
            {uploadedPhoto.originalName}
            {uploadedPhoto.size ? ` (${formatFileSize(uploadedPhoto.size)})` : ''}
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
        <Link to="/my-requests" className="btn-secondary">
          My requests
        </Link>
        {detailId && (
          <Link to={`/my-requests/${detailId}`} className="btn-secondary">
            View request details
          </Link>
        )}
        <Button type="button" variant="primary" onClick={onNewRequest}>
          Start a new request
        </Button>
      </div>
    </section>
  );
}
