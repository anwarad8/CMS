import { Button } from '../ui/Button';

export function CancelRequestDialog({
  open,
  requestId,
  loading = false,
  error = '',
  onConfirm,
  onClose,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-request-title"
        aria-describedby="cancel-request-description"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <h2 id="cancel-request-title" className="text-lg font-semibold text-slate-900">
          Cancel this request?
        </h2>
        <p id="cancel-request-description" className="mt-2 text-sm leading-6 text-slate-600">
          {requestId ? `${requestId} will be marked as Cancelled. ` : ''}
          This action cannot be undone.
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Keep request
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading} loadingText="Cancelling...">
            Cancel request
          </Button>
        </div>
      </div>
    </div>
  );
}
