import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import { dashboardPath } from '../context/roleRoutes.js';
import { PageState } from './UI.jsx';

export default function ProtectedRoute({ children, roles, allowPasswordChange = false }) {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading) return <PageState title="Checking your session" loading />;
  if (error) return <PageState title="Session unavailable" description={error} action={<button className="nd-button" onClick={refresh}>Try again</button>} />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (user.password_change_required && !allowPasswordChange) return <Navigate to="/change-password" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={dashboardPath(user.role)} replace />;
  return children;
}
