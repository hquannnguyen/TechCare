import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { TableSkeleton } from '../../components/Skeleton';
import PageHeading from '../../components/PageHeading';
import RequestList from '../../components/RequestList';
import { ErrorState } from '../../components/Feedback';
import { categoryApi, repairApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';
import { useDebouncedValue, useLiveQuery } from '../../hooks/useLiveQuery';

const BLANK = { code: '', customerName: '', categoryId: '', status: '' };
const STATUSES = [['PENDING', 'Chờ tiếp nhận'], ['QUOTED', 'Chờ duyệt báo giá'], ['IN_PROGRESS', 'Đang sửa chữa'], ['COMPLETED', 'Đã sửa xong'], ['DELIVERED', 'Đã bàn giao'], ['CANCELLED', 'Đã từ chối']];
const PAGE_SIZE = 10;

export default function TechRequestsPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(BLANK);
  const [page, setPage] = useState(0);

  useEffect(() => {
    categoryApi.getAll().then(res => setCategories(res.data)).catch(err => toast.error(extractErrorMessage(err)));
  }, [toast]);

  // Text fields wait for a pause in typing; selects apply at once.
  const code = useDebouncedValue(filters.code.trim(), 300);
  const customerName = useDebouncedValue(filters.customerName.trim(), 300);
  const params = useMemo(() => {
    const p = { page, size: PAGE_SIZE };
    if (code) p.code = code;
    if (customerName) p.customerName = customerName;
    if (filters.categoryId) p.categoryId = Number(filters.categoryId);
    if (filters.status) p.status = filters.status;
    return p;
  }, [page, code, customerName, filters.categoryId, filters.status]);
  const { data, error, initial, refreshing, retry } = useLiveQuery(p => repairApi.searchAll(p).then(res => res.data), params, JSON.stringify(params));

  // Clamp out-of-range page if the total list shrinks while viewing a later page.
  useEffect(() => {
    if (!data || error || refreshing) return;
    if (data.totalElements > 0 && data.content.length === 0 && page > 0) {
      const lastPage = Math.max(0, data.totalPages - 1);
      if (lastPage !== page) setPage(lastPage);
    }
  }, [data, error, refreshing, page]);

  const typing = filters.code.trim() !== code || filters.customerName.trim() !== customerName;
  const busy = typing || refreshing;
  const active = Object.values(filters).some(Boolean);
  const result = data || { content: [], totalElements: 0, totalPages: 0, number: 0 };

  const update = (field, value) => { setFilters(f => ({ ...f, [field]: value })); setPage(0); };
  const resetFilters = () => { setFilters(BLANK); setPage(0); };
  const clearButton = field => filters[field] && <button type="button" className="live-clear" aria-label="Xóa nội dung ô này" onClick={() => update(field, '')}><X size={14} /></button>;

  return <div className="space-y-6"><PageHeading title="Phiếu sửa chữa" description="Tra cứu yêu cầu, tiếp nhận thiết bị và cập nhật tiến độ xử lý." />
    <form role="search" aria-label="Tìm phiếu sửa chữa" noValidate onSubmit={e => e.preventDefault()} className="card filter-panel"><div className="filter-grid">
      <div><label className="field-label" htmlFor="request-code">Mã phiếu</label><div className="live-input"><Search size={16} aria-hidden="true" /><input id="request-code" type="search" className="input-field font-mono" value={filters.code} maxLength={100} autoComplete="off" onChange={e => update('code', e.target.value)} placeholder="REQ-…" />{clearButton('code')}</div></div>
      <div><label className="field-label" htmlFor="request-customer">Khách hàng</label><div className="live-input"><Search size={16} aria-hidden="true" /><input id="request-customer" type="search" className="input-field" value={filters.customerName} maxLength={100} autoComplete="off" onChange={e => update('customerName', e.target.value)} placeholder="Tên, điện thoại hoặc serial" />{clearButton('customerName')}</div></div>
      <div><label className="field-label" htmlFor="request-category">Loại thiết bị</label><select id="request-category" className="input-field" value={filters.categoryId} onChange={e => update('categoryId', e.target.value)}><option value="">Tất cả loại</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div><label className="field-label" htmlFor="request-status">Trạng thái</label><select id="request-status" className="input-field" value={filters.status} onChange={e => update('status', e.target.value)}><option value="">Tất cả trạng thái</option>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
    </div><div className="filter-actions"><span className="live-status" aria-live="polite">{busy ? <><span className="live-dot is-busy" aria-hidden="true" />Đang tìm…</> : <><span className="live-dot" aria-hidden="true" />Kết quả tự cập nhật khi bạn nhập hoặc chọn bộ lọc.</>}</span>
      <button type="button" onClick={resetFilters} disabled={!active} className="btn-secondary"><RotateCcw size={16} />Đặt lại</button></div></form>
    <section className="card overflow-hidden" aria-busy={busy}><header className="section-header"><h2 className="section-title">Danh sách phiếu</h2>{!initial && !busy && !error && <span className="text-sm text-stone-500"><strong className="font-mono text-ink-950">{result.totalElements}</strong> kết quả</span>}</header>
      {error ? <ErrorState message={extractErrorMessage(error)} onRetry={retry} /> : initial ? <TableSkeleton rows={5} columns={6} label="Đang tải phiếu…" />
        : <div className={`live-results ${busy ? 'is-stale' : ''}`}>{!result.content.length ? <div className="p-10 text-center"><h3 className="section-title">Không tìm thấy phiếu phù hợp</h3><p className="section-caption">{result.totalElements > 0 ? 'Trang hiện tại không còn dữ liệu sau khi danh sách thay đổi.' : 'Thử thay đổi điều kiện hoặc đặt lại bộ lọc.'}</p><div className="mt-5 flex justify-center gap-2">{result.totalElements > 0 && <button type="button" onClick={() => setPage(0)} className="btn-primary">Về trang đầu</button>}{active && <button type="button" onClick={resetFilters} className="btn-secondary">Đặt lại bộ lọc</button>}</div></div> : <RequestList requests={result.content} technician />}</div>}
      {!initial && !busy && !error && (result.totalPages > 1 || result.number > 0) && <footer className="pagination"><span>Trang {result.number + 1} / {Math.max(1, result.totalPages)}</span><div className="flex gap-2"><button type="button" className="btn-secondary" disabled={result.number === 0} onClick={() => setPage(p => Math.max(0, Math.min(p - 1, Math.max(0, result.totalPages - 1))))}><ChevronLeft size={16} />Trước</button><button type="button" className="btn-secondary" disabled={result.number + 1 >= result.totalPages} onClick={() => setPage(p => p + 1)}>Sau<ChevronRight size={16} /></button></div></footer>}
    </section>
  </div>;
}
