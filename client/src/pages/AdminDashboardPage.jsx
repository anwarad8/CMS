import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { MockModeBanner } from '../components/request/MockModeBanner';
import { RequestStatusBadge } from '../components/request/RequestStatusBadge';
import { Button } from '../components/ui/Button';
import { FormError } from '../components/ui/FormError';
import { listAdminRequests } from '../api/requestsApi';
import { getErrorMessage, getErrorStatus } from '../api/errorUtils';
import { formatDateTime } from '../utils/formatters';

const PAGE_LIMIT = 20;

/**
 * Sprint 3 Administrator Dashboard frame (`S3-06`).
 * Displays campus maintenance requests and entry points for worker accounts
 * and request assignment screens (implemented by Anwar in `S3-07`).
 */
export default function AdminDashboardPage() {
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);

  useEffect(() => {
    document.title = 'Admin Dashboard | Campus Maintenance System';
    let active = true;

    async function loadRequests() {
      try {
        const result = await listAdminRequests({ page, limit: PAGE_LIMIT });
        if (active) {
          setRequests(result.requests);
          setPagination(result.pagination);
          setError('');
          setErrorStatus(null);
        }
      } catch (loadError) {
        if (active) {
          setError(getErrorMessage(loadError));
          setErrorStatus(getErrorStatus(loadError));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRequests();
    return () => {
      active = false;
    };
  }, [page, reloadTick]);

  function triggerReload(targetPage = page) {
    setLoading(true);
    setError('');
    setErrorStatus(null);
    setPage(targetPage);
    setReloadTick((n) => n + 1);
  }

  const totalPages = pagination?.totalPages ?? 0;

  return (
    <>
      <PageHeader
        title="Administrator Dashboard"
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/assign" className="btn-primary">
              Assign requests
            </Link>
            <Link to="/admin/workers" className="btn-secondary">
              Worker accounts
            </Link>
          </div>
        }
      />

      <MockModeBanner
        feature="adminRequests"
        label="Using mock admin request list (switch VITE_USE_MOCK_ADMIN_REQUESTS=false once S3-04 list API is ready)."
        onScenarioChange={() => triggerReload(1)}
      />

      {loading && (
        <section
          role="status"
          aria-live="polite"
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-muted">Loading campus maintenance requests...</p>
          <div className="space-y-2.5" aria-hidden="true">
            <div className="h-16 animate-pulse rounded-lg bg-surface" />
            <div className="h-16 animate-pulse rounded-lg bg-surface" />
          </div>
        </section>
      )}

      {!loading && error && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <FormError message={error} />
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={() => triggerReload(page)}>
              Try again
            </Button>
            {(errorStatus === 401 || errorStatus === 403) && (
              <Link to="/login" className="btn-primary">
                Go to login
              </Link>
            )}
          </div>
        </section>
      )}

      {!loading && !error && requests.length === 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-ink">No maintenance requests found</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Submitted maintenance requests from students and staff will appear here for review
            and worker assignment.
          </p>
        </section>
      )}

      {!loading && !error && requests.length > 0 && (
        <section className="space-y-4" aria-label="Campus maintenance requests">
          {requests.map((request) => (
            <article
              key={request.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-line"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/admin/requests/${request.id}`}
                      className="truncate text-base font-semibold text-ink underline-offset-4 hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {request.title || 'Untitled request'}
                    </Link>
                    <RequestStatusBadge status={request.status} />
                  </div>

                  <p className="font-mono text-xs font-semibold text-brand">
                    {request.requestId}
                  </p>

                  <p className="text-sm text-slate-700">
                    {request.category} &middot; {request.building}
                    {request.campusArea ? ` (${request.campusArea})` : ''}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    {request.createdAt && (
                      <span>Submitted {formatDateTime(request.createdAt)}</span>
                    )}
                    {request.assignedWorker?.name && (
                      <span>Worker: {request.assignedWorker.name}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 sm:shrink-0">
                  <Link to={`/admin/requests/${request.id}`} className="btn-secondary">
                    View details
                  </Link>
                </div>
              </div>
            </article>
          ))}

          {pagination && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-muted">
              <p>
                Showing {requests.length} of {pagination.total} request
                {pagination.total === 1 ? '' : 's'}
                {totalPages > 1 ? ` (Page ${pagination.page} of ${totalPages})` : ''}
              </p>

              {totalPages > 1 && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => triggerReload(page - 1)}
                    className="min-h-10 px-3 py-1.5 text-sm"
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={page >= totalPages}
                    onClick={() => triggerReload(page + 1)}
                    className="min-h-10 px-3 py-1.5 text-sm"
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </>
  );
}
