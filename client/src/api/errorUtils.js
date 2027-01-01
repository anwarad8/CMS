/**
 * Normalize API and network errors into consistent structures for UI consumption.
 * Pages and components should always use these helpers instead of inspecting
 * raw Axios error objects directly.
 */

const STATUS_FALLBACK_MESSAGES = {
  400: 'Please check your input and try again.',
  401: 'Invalid credentials or your session has expired.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested item could not be found.',
  409: 'This action conflicts with the current state.',
  413: 'Photo must be 5 MB or smaller.',
  415: 'Photo must be a JPEG or PNG image.',
  422: 'Some fields could not be validated.',
  502: 'Could not store the photo right now. Your request was not saved. Please try again.',
  503: 'Service is temporarily unavailable. Please try again later.',
};

/**
 * Extract the HTTP status code from an Axios-shaped error, or null.
 * @param {unknown} err
 * @returns {number | null}
 */
export function getErrorStatus(err) {
  const status = err?.response?.status;
  return typeof status === 'number' ? status : null;
}

/**
 * Extract a user-friendly error message from any thrown error.
 *
 * @param {unknown} err
 * @returns {string}
 */
export function getErrorMessage(err) {
  if (!err || typeof err !== 'object') {
    return 'An unexpected error occurred. Please try again.';
  }

  // Timeout error from Axios
  if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
    return 'The request timed out. Please check your connection and try again.';
  }

  // Network error: request was sent but no response was received
  if ((err.request && !err.response) || err.message === 'Network Error') {
    return 'Unable to connect to the server. Please check your internet connection.';
  }

  // Server responded with an HTTP error payload
  if (err.response) {
    const { status, data } = err.response;

    if (data && typeof data.message === 'string' && data.message.trim()) {
      return data.message.trim();
    }

    if (data?.code === 'ACCOUNT_DEACTIVATED') {
      return 'Your account has been deactivated. Contact an administrator.';
    }

    if (status >= 500) {
      return 'Server error. Please try again later.';
    }

    if (STATUS_FALLBACK_MESSAGES[status]) {
      return STATUS_FALLBACK_MESSAGES[status];
    }

    return 'Request failed. Please try again.';
  }

  if (typeof err.message === 'string' && err.message.trim()) {
    return err.message.trim();
  }

  return 'An unexpected error occurred. Please try again.';
}

/**
 * Extract field-level validation errors as a plain `{ fieldName: message }` map.
 * Supports both `{ errors: { email: "..." } }` and array format `[{ field, message }]`.
 *
 * @param {unknown} err
 * @returns {Record<string, string>}
 */
export function getFieldErrors(err) {
  const rawErrors = err?.response?.data?.errors;
  if (!rawErrors) {
    return {};
  }

  // Handle array-based validation error lists if the backend returns them
  if (Array.isArray(rawErrors)) {
    return rawErrors.reduce((acc, item) => {
      if (item?.field && typeof item?.message === 'string' && !acc[item.field]) {
        acc[item.field] = item.message;
      }
      return acc;
    }, {});
  }

  if (typeof rawErrors === 'object') {
    return Object.entries(rawErrors).reduce((acc, [field, message]) => {
      if (typeof message === 'string' && message.trim()) {
        acc[field] = message.trim();
      }
      return acc;
    }, {});
  }

  return {};
}

/**
 * Apply server field errors onto react-hook-form fields via `setError` and
 * return a general banner error message when no field-specific errors apply.
 *
 * @param {unknown} err
 * @param {Function} setError
 * @param {string[]} knownFields
 * @param {Function} [setFocus]
 * @param {Record<string, string>} [fieldAliases]
 * @returns {string}
 */
export function applyServerFormErrors(err, setError, knownFields, setFocus, fieldAliases = {}) {
  const fieldErrors = getFieldErrors(err);
  let mappedCount = 0;
  let firstMappedField = null;

  for (const [serverField, message] of Object.entries(fieldErrors)) {
    const field = fieldAliases[serverField] ?? serverField;
    if (knownFields.includes(field)) {
      setError(field, { type: 'server', message });
      if (!firstMappedField) firstMappedField = field;
      mappedCount += 1;
    }
  }

  if (firstMappedField && typeof setFocus === 'function') {
    setFocus(firstMappedField);
  }

  return mappedCount > 0 ? '' : getErrorMessage(err);
}
