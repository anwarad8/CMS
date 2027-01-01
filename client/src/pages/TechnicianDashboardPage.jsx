import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { MockModeBanner } from '../components/request/MockModeBanner';
import { RequestStatusBadge } from '../components/request/RequestStatusBadge';
import { Button } from '../components/ui/Button';
import { FormError } from '../components/ui/FormError';
import { listWorkerAssignedRequests } from '../api/requestsApi';
import { getErrorMessage, getErrorStatus } from '../api/errorUtils';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/formatters';

const PAGE_LIMIT = 20;

/**
 * Sprint 3 Maintenance Worker Dashboard frame (`S3-06`).
 * Displays only requests currently assigned to the logged-in technician,
 * with status and a direct entry point to request details (`S3-07`).
 */
export default function TechnicianDashboardPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);

  useEffect(() => {
    document.title = 'Assigned Requests | Campus Maintenance System';
    let active = true;

    async function loadAssignedJobs() {
      try {
        const result = await listWorkerAssignedRequests({
          page,
          limit: PAGE_LIMIT,
          workerId: user?.id,
        });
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

    loadAssignedJobs();
    return () => {
      active = false;
    };
  }, [page, reloadTick, user?.id]);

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
      <PageHeader title="Assigned Requests" />

      <MockModeBanner
        feature="workerRequests"
        label="Using mock assigned worker jobs (switch VITE_USE_MOCK_WORKER_REQUESTS=false once S3-05 list API is ready)."
        onScenarioChange={() => triggerReload(1)}
      />

      {loading && (
        <section
          role="status"
          aria-live="polite"
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-muted">Loading your assigned jobs...</p>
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
          <h2 className="text-lg font-semibold text-ink">No assigned jobs right now</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            When an administrator assigns a campus maintenance request to you, it will appear
            here.
          </p>
        </section>
      )}

      {!loading && !error && requests.length > 0 && (
        <section className="space-y-4" aria-label="Assigned maintenance requests">
          {requests.map((request) => (
            <article
              key={request.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-line"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/technician/requests/${request.id}`}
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

                  {request.createdAt && (
                    <p className="text-xs text-muted">
                      Submitted {formatDateTime(request.createdAt)}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 sm:shrink-0">
                  <Link to={`/technician/requests/${request.id}`} className="btn-secondary">
                    View details
                  </Link>
                </div>
              </div>
            </article>
          ))}

          {pagination && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-muted">
              <p>
                Showing {requests.length} of {pagination.total} assigned job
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
