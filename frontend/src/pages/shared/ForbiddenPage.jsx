import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ForbiddenPage() {
  const { user } = useAuth();
  const defaultHome = !user ? '/login' : user.role === 'TECHNICIAN' ? '/tech/dashboard' : '/customer/devices';

  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center p-6 text-center font-sans">
      <div className="card max-w-md p-8 sm:p-10  border-stone-200">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-terracotta-600/5 text-ink-950 ring-8 ring-terracotta-600/20">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <h1 className="mt-6 text-2xl font-display font-medium text-stone-900">403 — Quyền truy cập bị từ chối</h1>
        <p className="mt-2 text-xs sm:text-sm text-stone-600 leading-relaxed">
          Tài khoản của bạn không có quyền xem nội dung này. Hãy quay về trang chính để tiếp tục sử dụng TechCare.
        </p>

        <div className="mt-8 flex flex-col gap-2.5">
          <Link to={defaultHome} className="btn-primary py-2.5">
            <Home className="h-4 w-4" /> {!user ? 'Về trang đăng nhập' : 'Về trang chính của bạn'}
          </Link>
          <button onClick={() => window.history.back()} className="btn-secondary py-2.5">
            <ArrowLeft className="h-4 w-4" /> Quay lại trang trước
          </button>
        </div>
      </div>
    </div>
  );
}
