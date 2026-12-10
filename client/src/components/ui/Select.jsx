import { forwardRef, useId } from 'react';
import { getDescribedBy } from '../../utils/fieldAria';
import { FormField } from './FormField';

/**
 * Accessible native <select> with the same label, required marker, helper text
 * and inline error behaviour as Input. `options` is a list of strings or
 * { value, label } objects. The first empty option works as a placeholder.
 */
export const Select = forwardRef(function Select(
  {
    label,
    id,
    name,
    options = [],
    placeholder = 'Select an option',
    error,
    helperText,
    required = false,
    optionalLabel = false,
    className = '',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const selectId = id || name || generatedId;

  return (
    <FormField
      inputId={selectId}
      label={label}
      required={required}
      optionalLabel={optionalLabel}
      helperText={helperText}
      error={error}
    >
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          name={name}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={getDescribedBy(selectId, { helperText, error })}
          className={[
            'block w-full min-h-12 appearance-none rounded-lg border bg-white py-2.5 pl-3.5 pr-10 text-base text-slate-900',
            'transition-colors duration-150',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600',
            'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600',
            error
              ? 'border-red-500 focus:border-red-600'
              : 'border-slate-300 hover:border-slate-400 focus:border-indigo-600',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => {
            const value = typeof option === 'string' ? option : option.value;
            const optionLabel = typeof option === 'string' ? option : option.label;
            return (
              <option key={value} value={value}>
                {optionLabel}
              </option>
            );
          })}
        </select>

        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </FormField>
  );
});
