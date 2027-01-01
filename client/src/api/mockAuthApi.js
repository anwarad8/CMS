import { tokenStorage } from '../utils/tokenStorage';

const MOCK_DELAY_MS = 800;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Derive a deterministic role from the email for testing role-based redirects.
 * @param {string} email
 * @returns {'admin' | 'technician' | 'staff' | 'student'}
 */
function inferMockLoginRole(email) {
  if (email.includes('admin')) return 'admin';
  if (email.includes('tech')) return 'technician';
  if (email.includes('staff')) return 'staff';
  return 'student';
}

/**
 * Build a readable display name from an email local-part when logging in.
 * @param {string} email
 * @returns {string}
 */
function formatNameFromEmail(email) {
  const localPart = email.split('@')[0] || 'Campus User';
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Encode user data into a JWT-shaped mock token so session restore on reload
 * works without storing a second user blob in localStorage.
 */
function createMockToken(user) {
  const payload = {
    user,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  };
  const json = JSON.stringify(payload);
  const base64 = btoa(unescape(encodeURIComponent(json)));
  return `mock.${base64}.signature`;
}

function decodeMockToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'mock') return null;

  try {
    const json = decodeURIComponent(escape(atob(parts[1])));
    const payload = JSON.parse(json);
    if (!payload?.user || (payload.exp && Date.now() > payload.exp)) {
      return null;
    }
    return payload.user;
  } catch {
    return null;
  }
}

export const mockAuthApi = {
  /**
   * Simulate POST /api/auth/login with realistic Axios error shapes.
   * Test accounts:
   * - password "Password1" -> success
   * - any other password -> 401 Invalid email or password
   * - offline@test.com -> simulated network error (no response object)
   * - server@test.com -> 500 Internal server error
   * - email containing "admin" -> role "admin"
   * - email containing "tech" -> role "technician"
   */
  async login({ email, password }) {
    await wait(MOCK_DELAY_MS);

    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (normalizedEmail === 'offline@test.com') {
      throw { request: {}, message: 'Network Error' };
    }

    if (normalizedEmail === 'server@test.com') {
      throw {
        response: {
          status: 500,
          data: { message: 'Internal server error. Please try again later.' },
        },
      };
    }

    if (
      normalizedEmail.includes('inactive') ||
      normalizedEmail.includes('deactivated')
    ) {
      throw {
        response: {
          status: 403,
          data: {
            code: 'ACCOUNT_DEACTIVATED',
            message: 'Your account has been deactivated. Contact an administrator.',
          },
        },
      };
    }

    if (password !== 'Password1') {
      throw {
        response: {
          status: 401,
          data: { message: 'Invalid email or password' },
        },
      };
    }

    const role = inferMockLoginRole(normalizedEmail);
    const user = {
      id: `mock-${role}-1`,
      name: formatNameFromEmail(normalizedEmail),
      email: normalizedEmail,
      role,
    };

    return {
      token: createMockToken(user),
      user,
    };
  },

  /**
   * Simulate POST /api/auth/register.
   * Test cases:
   * - taken@test.com -> 409 with field error `{ errors: { email: "Email already in use" } }`
   * - offline@test.com -> simulated network error
   * - server@test.com -> 500 server error
   * - otherwise -> 201-equivalent `{ token, user }`
   */
  async register({ name, email, role = 'student' }) {
    await wait(MOCK_DELAY_MS);

    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (normalizedEmail === 'offline@test.com') {
      throw { request: {}, message: 'Network Error' };
    }

    if (normalizedEmail === 'server@test.com') {
      throw {
        response: {
          status: 500,
          data: { message: 'Internal server error. Please try again later.' },
        },
      };
    }

    if (normalizedEmail === 'taken@test.com') {
      throw {
        response: {
          status: 409,
          data: {
            message: 'Unable to complete registration. Please review the highlighted fields.',
            errors: {
              email: 'Email already in use',
            },
          },
        },
      };
    }

    // Only student and staff may self-register
    const safeRole = role === 'staff' ? 'staff' : 'student';
    const user = {
      id: `mock-${Date.now()}`,
      name: String(name || '').trim(),
      email: normalizedEmail,
      role: safeRole,
    };

    return {
      token: createMockToken(user),
      user,
    };
  },

  /**
   * Restore user session from the stored mock token.
   * Mirrors real API 401 behavior if the token is invalid or expired.
   */
  async getCurrentUser() {
    await wait(200);

    const token = tokenStorage.getToken();
    const user = decodeMockToken(token);

    if (!user) {
      tokenStorage.clearToken();
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      throw {
        response: {
          status: 401,
          data: { message: 'Session expired. Please log in again.' },
        },
      };
    }

    return { user };
  },
};
