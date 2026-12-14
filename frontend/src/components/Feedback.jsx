import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
export function ErrorState({ message, onRetry }) {
  return <div role="alert" className="card feedback-panel"><AlertCircle size={30} strokeWidth={1.5} className="text-terracotta-600" aria-hidden="true" />
    <h2>Chưa thể tải dữ liệu</h2><p>{message}</p>
    {onRetry && <button type="button" className="btn-secondary" onClick={onRetry}><RefreshCw size={16} aria-hidden="true" />Thử lại</button>}</div>;
}
export function EmptyState({ title = 'Chưa có dữ liệu', description, children }) {
  return <div className="card feedback-panel"><Inbox size={32} strokeWidth={1.3} className="text-stone-500" aria-hidden="true" />
    <h2>{title}</h2>{description && <p>{description}</p>}{children}</div>;
}
