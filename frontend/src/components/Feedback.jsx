import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
export function ErrorState({ message, onRetry }) {
  return <div role="alert" className="card p-8 text-center"><AlertCircle className="mx-auto text-terracotta-600 h-8 w-8" aria-hidden="true" />
    <h2 className="font-bold mt-3">Chưa thể tải dữ liệu</h2><p className="text-stone-600 mt-2">{message}</p>
    {onRetry && <button type="button" className="btn-secondary mt-5" onClick={onRetry}><RefreshCw className="h-4 w-4" />Thử lại</button>}</div>;
}
export function EmptyState({ title = 'Chưa có dữ liệu', description, children }) {
  return <div className="card p-12 text-center"><Inbox className="h-10 w-10 text-stone-400 mx-auto" aria-hidden="true" />
    <h2 className="text-lg font-bold mt-4">{title}</h2><p className="text-stone-600 mt-2">{description}</p>{children}</div>;
}
