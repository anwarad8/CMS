import { forwardRef, useId } from 'react';
import { getDescribedBy } from '../../utils/fieldAria';
import { FormField } from './FormField';

/**
 * Accessible multi-line text field with the same label, required marker,
 * helper text and inline error behaviour as Input. Pass `characterCount` and
 * `maxCharacters` to show a live "n / max" counter under the field.
 */
export const Textarea = forwardRef(function Textarea(
  {
    label,
    id,
    name,
    rows = 5,
    error,
    helperText,
    required = false,
    optionalLabel = false,
    characterCount,
    maxCharacters,
    className = '',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const textareaId = id || name || generatedId;
  const showCounter = typeof characterCount === 'number' && typeof maxCharacters === 'number';
  const overLimit = showCounter && characterCount > maxCharacters;

  return (
    <FormField
      inputId={textareaId}
      label={label}
      required={required}
      optionalLabel={optionalLabel}
      helperText={helperText}
      error={error}
    >
      <textarea
        ref={ref}
        id={textareaId}
        name={name}
        rows={rows}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={getDescribedBy(textareaId, { helperText, error })}
        className={[
          'block w-full resize-y rounded-lg border bg-white px-3.5 py-2.5 text-base text-slate-900',
          'transition-colors duration-150',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
          error
            ? 'border-red-500 focus:border-red-600'
            : 'border-slate-300 hover:border-slate-400 focus:border-indigo-600',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />

      {showCounter && (
        <p
          className={`text-right text-xs ${overLimit ? 'font-semibold text-red-700' : 'text-slate-600'}`}
        >
          {characterCount} / {maxCharacters}
        </p>
      )}
    </FormField>
  );
});
