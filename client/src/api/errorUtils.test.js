import assert from 'node:assert/strict';
import test from 'node:test';
import { applyServerFormErrors, getErrorMessage } from './errorUtils.js';

test('returns deactivated account message for 403 ACCOUNT_DEACTIVATED errors', () => {
  const msg = getErrorMessage({
    response: {
      status: 403,
      data: {
        code: 'ACCOUNT_DEACTIVATED',
        message: 'Your account has been deactivated. Contact an administrator.',
      },
    },
  });
  assert.equal(msg, 'Your account has been deactivated. Contact an administrator.');

  const fallbackMsg = getErrorMessage({
    response: {
      status: 403,
      data: { code: 'ACCOUNT_DEACTIVATED' },
    },
  });
  assert.equal(fallbackMsg, 'Your account has been deactivated. Contact an administrator.');
});

test('maps nested request-location validation errors to form fields', () => {
  const fieldErrors = [];
  const focusedFields = [];

  const message = applyServerFormErrors(
    {
      response: {
        data: {
          message: 'Validation failed',
          errors: { 'location.building': 'Building is invalid' },
        },
      },
    },
    (field, error) => fieldErrors.push({ field, error }),
    ['building'],
    (field) => focusedFields.push(field),
    { 'location.building': 'building' }
  );

  assert.equal(message, '');
  assert.deepEqual(fieldErrors, [
    { field: 'building', error: { type: 'server', message: 'Building is invalid' } },
  ]);
  assert.deepEqual(focusedFields, ['building']);
});
