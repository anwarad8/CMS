/**
 * Build the aria-describedby value for a form field's helper text and error.
 * Ids follow the same `${inputId}-helper` / `${inputId}-error` pattern as Input.
 */
export function getDescribedBy(inputId, { helperText, error }) {
  return (
    [helperText ? `${inputId}-helper` : null, error ? `${inputId}-error` : null]
      .filter(Boolean)
      .join(' ') || undefined
  );
}
