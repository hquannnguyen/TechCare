import React from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorState } from './Feedback';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading, profileError, retryProfile } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-terracotta-600 border-t-transparent" />
          <p className="text-sm font-medium text-stone-600">Đang xác thực phiên làm việc...</p>
        </div>
      </div>
    );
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
