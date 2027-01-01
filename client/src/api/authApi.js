import { mockAuthApi } from './mockAuthApi';
import { realAuthApi } from './realAuthApi';

/**
 * Single switch between mock and real authentication APIs.
 * Pages, components, and AuthContext must import ONLY from this file.
 *
 * SECURITY RULE: Mock auth & mock roles must never work in production builds.
 */
const useMock = Boolean(import.meta.env?.DEV) && import.meta.env?.VITE_USE_MOCK === 'true';

if (import.meta.env?.DEV) {
  if (useMock) {
    console.info('[AuthAPI] Active mode: MOCK (VITE_USE_MOCK=true)');
  } else {
    console.info(
      '[AuthAPI] Active mode: REAL API ->',
      import.meta.env.VITE_API_URL || '(VITE_API_URL not set)'
    );
  }
}

export const authApi = useMock ? mockAuthApi : realAuthApi;
