import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'
import { CancelRequestDialog } from '../components/request/CancelRequestDialog'
import { Button } from '../components/ui/Button'
import { FormError } from '../components/ui/FormError'
import { cancelMyRequest, listMyRequests } from '../api/requestsApi'
import { getErrorMessage } from '../api/errorUtils'

/*
 * My Requests screen (SRS Figure 3.10).
 */
export default function MyRequests() {
  const [requests, setRequests] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [cancelError, setCancelError] = useState('')

  useEffect(() => {
    document.title = 'My Requests | Campus Maintenance System'
    let active = true

    async function loadRequests() {
      try {
        const result = await listMyRequests()
        if (active) {
          setRequests(result.requests)
          setPagination(result.pagination)
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadRequests()
    return () => {
      active = false
    }
  }, [])

  async function handleCancel() {
    if (!selectedRequest) return
    setCancelLoading(true)
    setCancelError('')
    try {
      const cancelled = await cancelMyRequest(selectedRequest.id)
      setRequests((current) =>
        current.map((request) => (request.id === cancelled.id ? { ...request, status: 'Cancelled' } : request))
      )
      setSelectedRequest(null)
    } catch (cancelRequestError) {
      setCancelError(getErrorMessage(cancelRequestError))
    } finally {
      setCancelLoading(false)
    }
  }

  return (
    <>
      <PageHeader
        title="My Requests"
        action={
          <Link to="/new-request" className="btn-primary">
            + New request
          </Link>
        }
      />
      {loading && (
        <section role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
          Loading requests...
        </section>
      )}
      {!loading && error && <FormError message={error} />}
      {!loading && !error && requests.length === 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-800">No maintenance requests yet.</p>
          <Link to="/new-request" className="btn-primary mt-4 inline-flex">Submit a request</Link>
        </section>
      )}
      {!loading && !error && requests.length > 0 && (
        <section className="space-y-4" aria-label="Your maintenance requests">
          {requests.map((request) => (
            <article key={request.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-semibold text-slate-900">{request.title || 'Untitled request'}</h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{request.status}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{request.requestId}</p>
                  <p className="mt-1 text-sm text-slate-600">{request.category} · {request.building}</p>
                  {request.createdAt && (
                    <p className="mt-1 text-xs text-slate-500">
                      Submitted {new Date(request.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/my-requests/${request.id}`} className="btn-secondary">View</Link>
                  {request.status === 'Submitted' && (
                    <>
                      <Link to={`/my-requests/${request.id}/edit`} className="btn-secondary">Edit</Link>
                      <Button
                        variant="danger"
                        onClick={() => {
                          setCancelError('')
                          setSelectedRequest(request)
                        }}
                      >
                        Cancel
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
          {pagination && (
            <p className="text-sm text-slate-500">
              Showing {requests.length} of {pagination.total} requests
            </p>
          )}
        </section>
      )}

      <CancelRequestDialog
        open={Boolean(selectedRequest)}
        requestId={selectedRequest?.requestId}
        loading={cancelLoading}
        error={cancelError}
        onConfirm={handleCancel}
        onClose={() => setSelectedRequest(null)}
      />
    </>
  )
}
