/**
 * Centralized role-to-route and role-to-navigation mappings.
 * Exact role strings must match `server/models/User.js`:
 * `'student' | 'staff' | 'technician' | 'admin'`.
 */

export const ROLE_ROUTES = {
  student: '/new-request',
  staff: '/new-request',
  technician: '/technician',
  admin: '/admin',
};

const ROLE_NAV_LINKS = {
  student: [
    { to: '/my-requests', label: 'My Requests' },
    { to: '/new-request', label: 'New Request' },
  ],
  staff: [
    { to: '/my-requests', label: 'My Requests' },
    { to: '/new-request', label: 'New Request' },
  ],
  admin: [
    { to: '/admin', label: 'All Requests' },
    { to: '/admin/assign', label: 'Assign Requests' },
    { to: '/admin/workers', label: 'Worker Accounts' },
  ],
  technician: [
    { to: '/technician', label: 'Assigned Requests' },
  ],
};

/**
 * Return the default landing path for a given user role.
 *
 * @param {string | undefined | null} role
 * @returns {string}
 */
export function getDefaultRouteForRole(role) {
  if (!role) return '/login';
  return ROLE_ROUTES[role] || '/new-request';
}

/**
 * Return only the navigation links the given role is allowed to access.
 *
 * @param {string | undefined | null} role
 * @returns {Array<{ to: string, label: string }>}
 */
export function getNavLinksForRole(role) {
  if (!role) return [];
  return ROLE_NAV_LINKS[role] || [];
}
