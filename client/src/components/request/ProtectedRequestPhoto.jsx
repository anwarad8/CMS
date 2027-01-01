import { useEffect, useState } from 'react';
import { fetchRequestPhoto } from '../../api/requestsApi';
import { getErrorMessage } from '../../api/errorUtils';
import { formatFileSize } from '../../utils/formatters';
import { Button } from '../ui/Button';

/**
 * Loads an authenticated request photo through the API service layer (`Blob`)
 * so Bearer tokens are sent (browser <img src> tags cannot attach auth headers),
 * and revokes the created object URL on cleanup.
 */
export function ProtectedRequestPhoto({ requestId, photo }) {
  const [state, setState] = useState({
    objectUrl: '',
    loading: Boolean(photo?.url && requestId),
    error: '',
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!photo?.url || !requestId) {
      return undefined;
    }

    let active = true;
    let createdUrl = '';

    async function load() {
      try {
        const blob = await fetchRequestPhoto(requestId, photo.url);
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setState({ objectUrl: createdUrl, loading: false, error: '' });
      } catch (err) {
        if (!active) return;
        setState({ objectUrl: '', loading: false, error: getErrorMessage(err) });
      }
    }

    load();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [requestId, photo?.url, attempt]);

  if (!photo?.url) return null;

  function handleRetry() {
    setState({ objectUrl: '', loading: true, error: '' });
    setAttempt((n) => n + 1);
  }

  return (
    <div className="mt-6 border-t border-slate-100 pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">Attached photo</h2>
        {photo.originalName && (
          <p className="text-xs text-muted">
            {photo.originalName}
            {photo.size ? ` · ${formatFileSize(photo.size)}` : ''}
          </p>
        )}
      </div>

      {state.loading && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex h-48 items-center justify-center rounded-lg border border-line bg-surface text-sm text-muted"
        >
          Loading attached photo...
        </div>
      )}

      {!state.loading && state.error && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>Could not load photo: {state.error}</span>
          <Button
            type="button"
            variant="secondary"
            onClick={handleRetry}
            className="min-h-9 px-3 py-1 text-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {!state.loading && !state.error && state.objectUrl && (
        <figure className="mt-3 overflow-hidden rounded-lg border border-line bg-surface">
          <img
            src={state.objectUrl}
            alt={
              photo.originalName
                ? `Maintenance issue photo: ${photo.originalName}`
                : 'Attached maintenance issue photo'
            }
            className="max-h-96 w-full bg-white object-contain"
          />
        </figure>
      )}
    </div>
  );
}
