import {useForm} from 'react-hook-form';
import { useEffect, useState } from 'react';
import { Laptop, Search, RotateCcw } from 'lucide-react';
import { deviceApi, categoryApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';
import { WarrantyBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorState } from '../../components/Feedback';

const emptyFilters = { serialNumber: '', customerId: '', categoryId: '' };

export default function TechDevicesPage() {
  const toast = useToast();
  const [devices, setDevices] = useState([]), [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(emptyFilters);
  const [loading, setLoading] = useState(true), [error, setError] = useState('');
  const {register, handleSubmit, reset, formState:{errors}} = useForm({defaultValues: emptyFilters});

  useEffect(() => {
    categoryApi.getAll().then(res => setCategories(res.data)).catch(err => toast.error(extractErrorMessage(err)));
  }, [toast]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = {};
    if (query.serialNumber.trim()) params.serialNumber = query.serialNumber.trim();
    if (query.customerId !== '') params.customerId = String(query.customerId).trim();
    if (query.categoryId) params.categoryId = query.categoryId;
    deviceApi.searchAll(params).then((d) => {
      if (!active) return;
      setDevices(d.data);
    }).catch(err => {
      if (active) setError(extractErrorMessage(err));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [query]);

  function clearFilters() {
    reset(emptyFilters);
    setQuery({...emptyFilters});
  }
  return <div className="space-y-6">
    <div className="page-heading"><div><h1>Hồ sơ thiết bị</h1><p>Tra cứu thiết bị, chủ sở hữu và thời hạn bảo hành.</p></div></div>
    <form className="card p-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 items-end" noValidate onSubmit={handleSubmit(values => setQuery({...values}))}>
      <div><label className="field-label" htmlFor="serial-filter">Số serial</label><input id="serial-filter" className="input-field" placeholder="Tìm theo serial…" maxLength={100} {...register('serialNumber')} /></div>
      <div><label className="field-label" htmlFor="customer-filter">Mã khách hàng</label><input id="customer-filter" type="number" min="1" className="input-field" placeholder="Ví dụ: 2" aria-invalid={!!errors.customerId} {...register('customerId',{validate:v=>v===''||(/^\d+$/.test(String(v).trim())&&Number.isSafeInteger(Number(v))&&Number(v)>0)||'Mã khách hàng phải là số nguyên dương hợp lệ'})} />{errors.customerId&&<p className="field-error">{errors.customerId.message}</p>}</div>
      <div><label className="field-label" htmlFor="category-filter">Loại thiết bị</label><select id="category-filter" className="input-field" {...register('categoryId')}><option value="">Tất cả loại</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="flex gap-2"><button disabled={loading} className="btn-primary flex-1"><Search size={18} />Tìm kiếm</button><button type="button" aria-label="Xóa bộ lọc" className="btn-secondary" onClick={clearFilters}><RotateCcw size={18} /></button></div>
    </form>
    {error ? <ErrorState message={error} onRetry={() => setQuery({...query})} /> : loading ? <div className="card h-64 animate-pulse" aria-label="Đang tải thiết bị" /> : !devices.length ? <EmptyState title="Không tìm thấy thiết bị" description="Thử đổi serial, mã khách hàng hoặc loại thiết bị." /> :
      <div className="card overflow-hidden"><div className="px-6 py-4 border-b font-semibold">{devices.length} thiết bị</div><div className="overflow-x-auto"><table className="data-table device-table"><thead><tr><th>Thiết bị</th><th>Serial</th><th>Khách hàng</th><th>Ngày mua</th><th>Bảo hành</th></tr></thead><tbody>{devices.map(d => <tr key={d.id}><td data-label="Thiết bị"><strong>{d.deviceName}</strong><div className="text-stone-500 text-sm">{d.brandName} · {d.categoryName} · {d.model}</div></td><td data-label="Serial" className="code-text">{d.serialNumber}</td><td data-label="Khách hàng">{d.customerName}<div className="text-sm text-stone-500">Mã KH: {d.customerId}</div></td><td data-label="Ngày mua" className="code-text">{formatDate(d.purchaseDate)}</td><td data-label="Bảo hành"><WarrantyBadge underWarranty={d.underWarranty} /><div className="code-text text-stone-500 mt-1">Đến {formatDate(d.warrantyEndDate)}</div></td></tr>)}</tbody></table></div></div>}
  </div>;
}
