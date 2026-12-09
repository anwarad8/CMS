import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/roleRoutes';
import { LoadingScreen } from './ui/LoadingScreen';

/**
 * Route guard for authenticated pages.
 * - Waits until initial session restore completes
 * - Redirects unauthenticated visitors to `/login`
 * - Redirects users whose role is not in `allowedRoles` to their role home
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return children;
}
