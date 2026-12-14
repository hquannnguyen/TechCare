import React, { lazy, Suspense } from 'react';
import TechDevicesPage from './pages/tech/TechDevicesPage';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import AuthLayout from './components/AuthLayout';
import PageLoading from './components/PageLoading';
import { ErrorState } from './components/Feedback';
import { WorkspaceLoaderProvider } from './components/WorkspaceLoader';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ProfilePage from './pages/shared/ProfilePage';
import ForbiddenPage from './pages/shared/ForbiddenPage';

const CustomerDevicesPage = lazy(() => import('./pages/customer/CustomerDevicesPage'));
import CustomerRequestsPage from './pages/customer/CustomerRequestsPage';
import CustomerRequestDetailPage from './pages/customer/CustomerRequestDetailPage';

const TechDashboardPage = lazy(() => import('./pages/tech/TechDashboardPage'));
import TechRequestsPage from './pages/tech/TechRequestsPage';
import TechRequestDetailPage from './pages/tech/TechRequestDetailPage';
import TechCategoriesPage from './pages/tech/TechCategoriesPage';

function RootRedirect() {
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
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'TECHNICIAN' ? '/tech/dashboard' : '/customer/devices'} replace />;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <AuthProvider><WorkspaceLoaderProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
            <Route path="/403" element={<ForbiddenPage />} />

            {/* Authenticated Shared */}
            <Route element={<ProtectedRoute allowedRoles={['CUSTOMER', 'TECHNICIAN']} />}>
              <Route element={<AppLayout />}>
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Customer Routes */}
            <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
              <Route element={<AppLayout />}>
                <Route path="/customer/devices" element={<Suspense fallback={<PageLoading label="Đang tải thiết bị…" />}><CustomerDevicesPage /></Suspense>} />
                <Route path="/customer/requests" element={<CustomerRequestsPage />} />
                <Route path="/customer/requests/:id" element={<CustomerRequestDetailPage />} />
              </Route>
            </Route>

            {/* Technician Routes */}
            <Route element={<ProtectedRoute allowedRoles={['TECHNICIAN']} />}>
              <Route element={<AppLayout />}>
                <Route path="/tech/dashboard" element={<Suspense fallback={<PageLoading label="Đang tải thống kê…" />}><TechDashboardPage /></Suspense>} />
                <Route path="/tech/requests" element={<TechRequestsPage />} />
                <Route path="/tech/requests/:id" element={<TechRequestDetailPage />} />
                <Route path="/tech/devices" element={<TechDevicesPage />} />
                <Route path="/tech/categories" element={<TechCategoriesPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </WorkspaceLoaderProvider></AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
