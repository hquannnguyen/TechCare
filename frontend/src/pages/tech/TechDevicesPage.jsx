import { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, X } from 'lucide-react';
import { TableSkeleton } from '../../components/Skeleton';
import { deviceApi, categoryApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { WarrantyBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorState } from '../../components/Feedback';
import { useDebouncedValue, useLiveQuery } from '../../hooks/useLiveQuery';

const BLANK = { serialNumber: '', customerId: '', categoryId: '' };

export default function TechDevicesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(BLANK);

  useEffect(() => {
    categoryApi.getAll().then(res => setCategories(res.data)).catch(err => toast.error(extractErrorMessage(err)));
  }, [toast]);

  const serialNumber = useDebouncedValue(filters.serialNumber.trim(), 300);
  const customerId = useDebouncedValue(filters.customerId.trim(), 300);
  const customerIdError = customerId !== '' && !(/^\d+$/.test(customerId) && Number.isSafeInteger(Number(customerId)) && Number(customerId) > 0)
    ? 'Mã khách hàng phải là số nguyên dương hợp lệ' : '';
  const params = useMemo(() => Object.fromEntries(Object.entries({ serialNumber, customerId, categoryId: filters.categoryId }).filter(([, v]) => v !== '')),
    [serialNumber, customerId, filters.categoryId]);
  const { data: devices, error, initial, refreshing, retry } = useLiveQuery(p => deviceApi.searchAll(p).then(res => res.data), params, JSON.stringify(params), !customerIdError);

  const typing = filters.serialNumber.trim() !== serialNumber || filters.customerId.trim() !== customerId;
  const busy = typing || refreshing;
  const active = Object.values(filters).some(Boolean);
  const list = devices || [];
  const update = (field, value) => setFilters(f => ({ ...f, [field]: value }));
  const clearButton = field => filters[field] && <button type="button" className="live-clear" aria-label="Xóa nội dung ô này" onClick={() => update(field, '')}><X size={14} /></button>;

  return <div className="space-y-6">
    <div className="page-heading"><div><h1>Hồ sơ thiết bị</h1><p>Tra cứu thiết bị, chủ sở hữu và thời hạn bảo hành.</p></div></div>
    <form role="search" aria-label="Tìm hồ sơ thiết bị" className="card filter-panel" noValidate onSubmit={e => e.preventDefault()}>
      <div className="filter-grid filter-grid-3">
        <div><label className="field-label" htmlFor="serial-filter">Số serial</label><div className="live-input"><Search size={16} aria-hidden="true" /><input id="serial-filter" type="search" className="input-field font-mono" placeholder="Tìm theo serial…" maxLength={100} autoComplete="off" value={filters.serialNumber} onChange={e => update('serialNumber', e.target.value)} />{clearButton('serialNumber')}</div></div>
        <div><label className="field-label" htmlFor="customer-filter">Mã khách hàng</label><div className="live-input"><Search size={16} aria-hidden="true" /><input id="customer-filter" inputMode="numeric" className="input-field font-mono" placeholder="Ví dụ: 2" autoComplete="off" aria-invalid={!!customerIdError} aria-describedby={customerIdError ? 'customer-filter-error' : undefined} value={filters.customerId} onChange={e => update('customerId', e.target.value)} />{clearButton('customerId')}</div>{customerIdError && <p id="customer-filter-error" className="field-error">{customerIdError}</p>}</div>
        <div><label className="field-label" htmlFor="category-filter">Loại thiết bị</label><select id="category-filter" className="input-field" value={filters.categoryId} onChange={e => update('categoryId', e.target.value)}><option value="">Tất cả loại</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <div className="filter-actions"><span className="live-status" aria-live="polite">{busy && !customerIdError ? <><span className="live-dot is-busy" aria-hidden="true" />Đang tìm…</> : <><span className="live-dot" aria-hidden="true" />Kết quả tự cập nhật khi bạn nhập hoặc chọn bộ lọc.</>}</span>
        <button type="button" disabled={!active} className="btn-secondary" onClick={() => setFilters(BLANK)}><RotateCcw size={16} />Đặt lại</button></div>
    </form>
    {error ? <ErrorState message={extractErrorMessage(error)} onRetry={retry} /> : initial ? <div className="card overflow-hidden"><TableSkeleton rows={4} columns={5} label="Đang tải thiết bị…" /></div>
      : <div className={`live-results ${busy || customerIdError ? 'is-stale' : ''}`} aria-busy={busy}>{!list.length ? <EmptyState title="Không tìm thấy thiết bị" description="Thử đổi serial, mã khách hàng hoặc loại thiết bị." /> :
        <div className="card overflow-hidden"><header className="section-header"><h2 className="section-title">Danh sách thiết bị</h2>{!busy && !customerIdError && <span className="text-sm text-stone-500"><strong className="font-mono text-ink-950">{list.length}</strong> thiết bị</span>}</header><div className="overflow-x-auto"><table className="data-table device-table"><thead><tr><th>Thiết bị</th><th>Serial</th><th>Khách hàng</th><th>Ngày mua</th><th>Bảo hành</th></tr></thead><tbody>{list.map(d => <tr key={d.id}><td data-label="Thiết bị"><strong>{d.deviceName}</strong><div className="text-stone-500 text-sm">{d.brandName} · {d.categoryName} · {d.model}</div></td><td data-label="Serial" className="code-text">{d.serialNumber}</td><td data-label="Khách hàng">{d.customerName}<div className="text-sm text-stone-500">Mã KH: {d.customerId}</div></td><td data-label="Ngày mua" className="code-text">{formatDate(d.purchaseDate)}</td><td data-label="Bảo hành"><WarrantyBadge underWarranty={d.underWarranty} /><div className="code-text text-stone-500 mt-1">Đến {formatDate(d.warrantyEndDate)}</div></td></tr>)}</tbody></table></div></div>}</div>}
  </div>;
}
