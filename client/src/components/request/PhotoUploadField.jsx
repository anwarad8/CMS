import { useEffect, useId, useRef, useState } from 'react';
import { getDescribedBy } from '../../utils/fieldAria';
import { formatFileSize } from '../../utils/formatters';
import { FormField } from '../ui/FormField';
import { Button } from '../ui/Button';

/**
 * Accessible single-photo upload control (JPEG or PNG, max 5 MB) with
 * client-side preview, replace, and remove actions.
 */
export function PhotoUploadField({
  id,
  name = 'photo',
  label = 'Photo',
  helperText = 'Optional. Choose one JPEG or PNG image up to 5 MB. Avoid faces and private belongings.',
  error,
  value,
  disabled = false,
  onChangeFiles,
  onBlur,
}) {
  const generatedId = useId();
  const inputId = id || name || generatedId;
  const inputRef = useRef(null);
  const [preview, setPreview] = useState({ file: null, url: '' });

  const selectedFile = value?.[0] ?? null;
  const isImagePreviewable =
    selectedFile &&
    ['image/jpeg', 'image/png'].includes(String(selectedFile.type || '').toLowerCase()) &&
    selectedFile.size > 0;

  useEffect(() => {
    if (!isImagePreviewable || typeof FileReader === 'undefined') {
      return undefined;
    }

    let active = true;
    const reader = new FileReader();

    reader.onload = () => {
      if (active && typeof reader.result === 'string') {
        setPreview({ file: selectedFile, url: reader.result });
      }
    };

    reader.readAsDataURL(selectedFile);

    return () => {
      active = false;
      if (reader.readyState === FileReader.LOADING) {
        reader.abort();
      }
    };
  }, [selectedFile, isImagePreviewable]);

  const previewUrl =
    isImagePreviewable && preview.file === selectedFile ? preview.url : '';

  function handleFileChange(event) {
    const files = event.target.files;
    onChangeFiles?.(files);
  }

  function handleReplace() {
    if (disabled) return;
    inputRef.current?.click();
  }

  function handleRemove() {
    if (disabled) return;
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onChangeFiles?.([]);
    inputRef.current?.focus();
  }

  return (
    <FormField
      inputId={inputId}
      label={label}
      optionalLabel
      helperText={helperText}
      error={error}
    >
      <div className="space-y-3">
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type="file"
          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
          disabled={disabled}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={getDescribedBy(inputId, { helperText, error })}
          onChange={handleFileChange}
          onBlur={onBlur}
          className={[
            'block w-full min-h-12 rounded-lg border bg-white px-3 py-2 text-sm text-ink',
            'file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-brand-light file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand hover:file:bg-brand/15',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
            'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-muted',
            error ? 'border-red-500' : 'border-line hover:border-brand',
          ].join(' ')}
        />

        {selectedFile && (
          <div className="rounded-lg border border-line bg-surface p-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={`Selected preview: ${selectedFile.name}`}
                    className="h-16 w-16 shrink-0 rounded-md border border-line bg-white object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-line bg-white text-xs font-medium text-muted">
                    No preview
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-muted">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  onClick={handleReplace}
                  className="min-h-10 px-3 py-1.5 text-sm"
                >
                  Replace photo
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={disabled}
                  onClick={handleRemove}
                  className="min-h-10 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                >
                  Remove photo
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </FormField>
  );
}
