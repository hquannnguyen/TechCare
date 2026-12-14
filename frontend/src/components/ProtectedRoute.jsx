import React from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorState } from './Feedback';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading, profileError, retryProfile } = useAuth();

  if (loading) {
    // The app-level workspace scene covers the session check on page load.
    return null;
  }

  if (profileError) {
    return (
      <main className="min-h-screen grid place-items-center bg-canvas p-4">
        <div className="w-full max-w-md space-y-4 text-center">
          <ErrorState message={profileError} onRetry={retryProfile} />
          <Link className="text-link inline-flex min-h-11 items-center" to="/login">Về trang đăng nhập</Link>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}
