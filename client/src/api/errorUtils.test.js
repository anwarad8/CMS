import assert from 'node:assert/strict';
import test from 'node:test';
import { applyServerFormErrors } from './errorUtils.js';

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
