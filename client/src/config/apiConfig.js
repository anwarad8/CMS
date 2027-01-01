/**
 * Centralized feature-level API switches.
 *
 * Each Sprint 2 / Sprint 3 feature can be moved from mock -> real independently
 * in `client/.env.development`.
 *
 * SECURITY RULE: Mocks are strictly restricted to development (`import.meta.env.DEV`).
 * In production builds (`vite build`), `isMockEnabled()` ALWAYS returns `false`.
 */

function parseBooleanFlag(value, fallback) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

const isDevRuntime = Boolean(import.meta.env?.DEV);
const globalMockDefault = isDevRuntime && import.meta.env?.VITE_USE_MOCK === 'true';

export const API_MOCK_FLAGS = {
  upload: isDevRuntime && parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_UPLOAD, globalMockDefault),
  list: isDevRuntime && parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_LIST, globalMockDefault),
  details: isDevRuntime && parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_DETAILS, globalMockDefault),
  adminRequests:
    isDevRuntime &&
    parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_ADMIN_REQUESTS, globalMockDefault),
  workerRequests:
    isDevRuntime &&
    parseBooleanFlag(import.meta.env?.VITE_USE_MOCK_WORKER_REQUESTS, globalMockDefault),
};

export function isMockEnabled(feature) {
  if (!isDevRuntime) return false;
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
  adminRequests: 'normal',
  workerRequests: 'normal',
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
  adminRequests: [
    { value: 'normal', label: 'Normal (all requests)' },
    { value: 'empty', label: 'Empty queue (0 requests)' },
    { value: 'loading', label: 'Slow loading' },
    { value: 'server-error', label: 'Server error (500)' },
    { value: 'unauthorized', label: 'Forbidden (403)' },
  ],
  workerRequests: [
    { value: 'normal', label: 'Normal (assigned jobs)' },
    { value: 'empty', label: 'No assigned jobs' },
    { value: 'loading', label: 'Slow loading' },
    { value: 'server-error', label: 'Server error (500)' },
    { value: 'unauthorized', label: 'Forbidden (403)' },
  ],
};

export function getMockScenario(feature) {
  if (!isDevRuntime) return 'normal';
  return mockScenarioState[feature] || 'normal';
}

export function setMockScenario(feature, scenario) {
  if (!isDevRuntime) return;
  if (Object.prototype.hasOwnProperty.call(mockScenarioState, feature)) {
    mockScenarioState[feature] = scenario || 'normal';
  }
}
