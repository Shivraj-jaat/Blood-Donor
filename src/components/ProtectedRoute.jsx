import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function getHomePathForProfile(profile) {
  if (!profile) return '/user/login';
  if (profile.role === 'super_admin') return '/super-admin/dashboard';
  if (profile.role === 'admin') {
    return profile.approvalStatus === 'approved' ? '/admin/dashboard' : '/admin/pending';
  }
  return '/user/dashboard';
}

export default function ProtectedRoute({
  allowedRole,
  allowedRoles,
  requireApprovedAdmin = false,
  children,
}) {
  const { user, userProfile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="h-8 w-8 animate-spin text-rose-600" />
        <p className="text-sm font-medium">Verifying account access...</p>
      </div>
    );
  }

  const permittedRoles = allowedRoles || (allowedRole ? [allowedRole] : null);

  if (!user || !userProfile) {
    if (permittedRoles?.includes('super_admin') && !permittedRoles.includes('admin')) {
      return <Navigate to="/super-admin/login" replace />;
    }
    if (permittedRoles?.includes('admin')) {
      return <Navigate to="/admin/login" replace />;
    }
    return <Navigate to="/user/login" replace />;
  }

  if (permittedRoles && !permittedRoles.includes(userProfile.role)) {
    return <Navigate to={getHomePathForProfile(userProfile)} replace />;
  }

  if (
    requireApprovedAdmin &&
    userProfile.role === 'admin' &&
    userProfile.approvalStatus !== 'approved'
  ) {
    return <Navigate to="/admin/pending" replace />;
  }

  return children;
}
