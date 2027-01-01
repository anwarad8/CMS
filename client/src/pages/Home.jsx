import { Link, Navigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/roleRoutes';

/*
 * "Home / Log in" entry point from SRS Figure 3.7.
 * Authenticated users are redirected directly to their role's landing page.
 */
export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return (
    <>
      <PageHeader title="Welcome" />
      <p className="max-w-2xl text-muted">
        Report a maintenance problem on campus and follow its progress. Log in with your
        institutional account to continue.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/login" className="btn-primary">
          Log in
        </Link>
        <Link to="/register" className="btn-secondary">
          Register
        </Link>
      </div>
    </>
  );
}
