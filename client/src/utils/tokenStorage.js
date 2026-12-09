/**
 * Token storage utility.
 *
 * Isolates all browser storage reads/writes in one module so the app can later
 * migrate to httpOnly cookies (managed by the backend) without touching any
 * pages, components, or API adapters.
 */

const TOKEN_KEY = 'cms_auth_token';

export const tokenStorage = {
  /**
   * Read the stored JWT token, or null if absent/unavailable.
   * @returns {string | null}
   */
  getToken() {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  /**
   * Persist the JWT token.
   * @param {string} token
   */
  setToken(token) {
    if (!token) return;
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Ignore storage errors (e.g. private mode quota) so auth flow doesn't crash
    }
  },

  /**
   * Remove the persisted JWT token on logout or session expiry.
   */
  clearToken() {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
