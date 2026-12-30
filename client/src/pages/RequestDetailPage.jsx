import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { CancelRequestDialog } from '../components/request/CancelRequestDialog';
import { Button } from '../components/ui/Button';
import { FormError } from '../components/ui/FormError';
import { cancelMyRequest, getMyRequest } from '../api/requestsApi';
import { getErrorMessage } from '../api/errorUtils';

export default function RequestDetailPage() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    let active = true;
    document.title = 'Request Details | Campus Maintenance System';

    async function loadRequest() {
      try {
        const result = await getMyRequest(id);
        if (active) setRequest(result);
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRequest();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleCancel() {
    setCancelLoading(true);
    setCancelError('');
    try {
      const cancelled = await cancelMyRequest(id);
      setRequest(cancelled);
      setDialogOpen(false);
    } catch (cancelRequestError) {
      setCancelError(getErrorMessage(cancelRequestError));
    } finally {
      setCancelLoading(false);
    }
  }

  if (loading) {
    return (
      <section role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
        Loading request...
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-4">
        <PageHeader title="Request Details" />
        <FormError message={error} />
        <Link to="/my-requests" className="btn-secondary">Back to my requests</Link>
      </section>
    );
  }

  const isSubmitted = request.status === 'Submitted';
  const location = request.location ?? {};

  return (
    <>
      <PageHeader
        title={request.requestId || 'Request Details'}
        action={<Link to="/my-requests" className="btn-secondary">Back to my requests</Link>}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Status</p>
            <p className="mt-1 font-semibold text-slate-900">{request.status}</p>
          </div>
          {isSubmitted && (
            <div className="flex flex-wrap gap-3">
              <Link to={`/my-requests/${id}/edit`} className="btn-secondary">Edit request</Link>
              <Button variant="danger" onClick={() => setDialogOpen(true)}>Cancel request</Button>
            </div>
          )}
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Title</dt><dd className="mt-1 font-medium">{request.title || 'Untitled request'}</dd></div>
          <div><dt className="text-sm text-slate-500">Category</dt><dd className="mt-1">{request.category}</dd></div>
          <div className="sm:col-span-2"><dt className="text-sm text-slate-500">Description</dt><dd className="mt-1 whitespace-pre-wrap">{request.description}</dd></div>
          <div><dt className="text-sm text-slate-500">Campus area</dt><dd className="mt-1">{location.campusArea}</dd></div>
          <div><dt className="text-sm text-slate-500">Building</dt><dd className="mt-1">{location.building}</dd></div>
          {location.floor && <div><dt className="text-sm text-slate-500">Floor</dt><dd className="mt-1">{location.floor}</dd></div>}
          {location.room && <div><dt className="text-sm text-slate-500">Room</dt><dd className="mt-1">{location.room}</dd></div>}
        </dl>

        {request.rejectionReason && (
          <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-800">Rejection reason</p>
            <p className="mt-1 text-sm text-red-700">{request.rejectionReason}</p>
          </div>
        )}

        {request.photo?.url && (
          <div className="mt-6">
            <p className="text-sm text-slate-500">Photo</p>
            <a href={request.photo.url} target="_blank" rel="noreferrer" className="mt-1 inline-block font-medium text-brand underline">
              View attached photo
            </a>
          </div>
        )}
      </section>

      <CancelRequestDialog
        open={dialogOpen}
        requestId={request.requestId}
        loading={cancelLoading}
        error={cancelError}
        onConfirm={handleCancel}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
}
