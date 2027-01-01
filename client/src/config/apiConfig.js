/**
 * Centralized feature-level API switches (upload, list, details).
 *
 * Each Sprint 2 feature can be moved from mock -> real independently by setting
 * its environment variable in `client/.env.development`:
 *   - VITE_USE_MOCK_UPLOAD=true|false
 *   - VITE_USE_MOCK_LIST=true|false
 *   - VITE_USE_MOCK_DETAILS=true|false
 *
 * If a per-feature variable is omitted, it falls back to VITE_USE_MOCK.
 */

function parseBooleanFlag(value, fallback) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

const globalMockDefault = import.meta.env?.VITE_USE_MOCK === 'true';

export const API_MOCK_FLAGS = {
  upload: parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_UPLOAD, globalMockDefault),
  list: parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_LIST, globalMockDefault),
  details: parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_DETAILS, globalMockDefault),
};

export function isMockEnabled(feature) {
  return Boolean(API_MOCK_FLAGS[feature]);
}

/**
 * Dev-only mock scenario state so QA/frontend devs can test empty, loading,
 * server error, unauthorized, and not-found states on demand without falling
 * back from real API errors.
 */
const mockScenarioState = {
  upload: 'normal',
  list: 'normal',
  details: 'normal',
};

export const MOCK_SCENARIOS = {
  upload: [
    { value: 'normal', label: 'Normal (201 Created)' },
    { value: 'server-error', label: 'Storage failure (502)' },
    { value: 'unauthorized', label: 'Session expired (401)' },
  ],
  list: [
    { value: 'normal', label: 'Normal (newest first)' },
    { value: 'empty', label: 'Empty list (0 requests)' },
    { value: 'loading', label: 'Slow loading' },
    { value: 'server-error', label: 'Server error (500)' },
    { value: 'unauthorized', label: 'Unauthorized (403)' },
  ],
  details: [
    { value: 'normal', label: 'Normal (by ID)' },
    { value: 'loading', label: 'Slow loading' },
    { value: 'not-found', label: 'Not found (404)' },
    { value: 'unauthorized', label: 'Unauthorized (403)' },
    { value: 'server-error', label: 'Server error (500)' },
  ],
};

export function getMockScenario(feature) {
  if (!import.meta.env?.DEV) return 'normal';
  return mockScenarioState[feature] || 'normal';
}

export function setMockScenario(feature, scenario) {
  if (!import.meta.env?.DEV) return;
  if (Object.prototype.hasOwnProperty.call(mockScenarioState, feature)) {
    mockScenarioState[feature] = scenario || 'normal';
  }
}
