import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/roleRoutes';
import { LoadingScreen } from './ui/LoadingScreen';

/**
 * Route guard for public guest pages (/login, /register).
 * Redirects already-authenticated users to their role-specific landing page.
 */
export function GuestRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return children;
}
