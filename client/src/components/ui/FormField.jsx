/**
 * Shared label / helper text / inline error frame for Select and Textarea.
 * It mirrors the markup of Input (Dani, PR #1) so all fields look and read
 * the same. Input itself is left untouched.
 */
export function FormField({
  inputId,
  label,
  required = false,
  optionalLabel = false,
  helperText,
  error,
  children,
}) {
  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-800">
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {optionalLabel && <span className="text-xs text-slate-600">Optional</span>}
      </div>

      {helperText && (
        <p id={`${inputId}-helper`} className="text-xs leading-relaxed text-slate-600">
          {helperText}
        </p>
      )}

      {children}

      {error && (
        <p id={`${inputId}-error`} className="flex items-start gap-1.5 text-sm text-red-700">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="mt-0.5 h-4 w-4 shrink-0"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
