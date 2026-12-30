import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { RequestForm } from '../components/request/RequestForm';
import { FormError } from '../components/ui/FormError';
import { editMyRequest, getMyRequest } from '../api/requestsApi';
import { getErrorMessage } from '../api/errorUtils';

export default function EditRequestPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [removePhoto, setRemovePhoto] = useState(false);

  useEffect(() => {
    let active = true;
    document.title = 'Edit Request | Campus Maintenance System';

    async function loadRequest() {
      try {
        const result = await getMyRequest(id);
        if (active) setRequest(result);
      } catch (error) {
        if (active) setPageError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRequest();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleValidSubmit(values) {
    if (removePhoto && values.photo?.length) {
      throw new Error('Choose either a replacement photo or remove the existing photo, not both.');
    }
    await editMyRequest(id, values, { removePhoto });
    navigate(`/my-requests/${id}`, { replace: true });
  }

  if (loading) {
    return (
      <section role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
        Loading request...
      </section>
    );
  }

  if (pageError) {
    return (
      <section className="space-y-4">
        <PageHeader title="Edit Request" />
        <FormError message={pageError} />
        <Link to="/my-requests" className="btn-secondary">Back to my requests</Link>
      </section>
    );
  }

  if (request?.status !== 'Submitted') {
    return (
      <section className="space-y-4">
        <PageHeader title="Edit Request" />
        <FormError message="Only requests with status Submitted can be edited." />
        <Link to={`/my-requests/${id}`} className="btn-secondary">View request</Link>
      </section>
    );
  }

  const initialValues = {
    title: request.title ?? '',
    description: request.description ?? '',
    category: request.category ?? '',
    campusArea: request.location?.campusArea ?? '',
    building: request.location?.building ?? '',
    floor: request.location?.floor ?? '',
    room: request.location?.room ?? '',
  };

  return (
    <>
      <PageHeader
        title="Edit Request"
        action={<Link to={`/my-requests/${id}`} className="btn-secondary">Back to details</Link>}
      />
      {request.photo && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-700">Current photo: <span className="font-medium">{request.photo.originalName}</span></span>
          <label className="flex items-center gap-2 text-slate-700">
            <input
              type="checkbox"
              checked={removePhoto}
              onChange={(event) => setRemovePhoto(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Remove existing photo
          </label>
        </div>
      )}
      <RequestForm
        initialValues={initialValues}
        onValidSubmit={handleValidSubmit}
        onCancel={() => navigate(`/my-requests/${id}`)}
        submitLabel="Save changes"
        cancelLabel="Discard changes"
        ariaLabel="Edit maintenance request"
        photoHelperText="Optional. Choose a JPEG or PNG up to 5 MB to replace the existing photo."
      />
    </>
  );
}
