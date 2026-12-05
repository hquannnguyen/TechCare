import {useForm} from 'react-hook-form';
import PageHeading from '../../components/PageHeading';
import RequestList from '../../components/RequestList';
import { ErrorState } from '../../components/Feedback';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  ArrowUpRight,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { categoryApi, repairApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatDateTime, formatVND } from '../../utils/format';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';

export default function TechRequestsPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0, number: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [filters, setFilters] = useState({
    code: '',
    customerName: '',
    categoryId: '',
    status: '',
    page: 0,
    size: 10,
  });

  const [query, setQuery] = useState(filters);
  const {register:registerSearch,handleSubmit:validateSearch,formState:{errors:searchErrors}}=useForm({values:filters});

  useEffect(() => {
    categoryApi.getAll().then((res) => setCategories(res.data)).catch(err => toast.error(extractErrorMessage(err)));
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      let clamped = false;
      setLoading(true);
      setLoadError('');
      const params = { page: query.page, size: query.size };
      if (query.code.trim()) params.code = query.code.trim();
      if (query.customerName.trim()) params.customerName = query.customerName.trim();
      if (query.categoryId) params.categoryId = Number(query.categoryId);
      if (query.status) params.status = query.status;

      try {
        const res = await repairApi.searchAll(params);
        if (!active) return;
        if (res.data.totalElements > 0 && res.data.content.length === 0 && query.page > 0) {
          const lastPage = Math.max(0, res.data.totalPages - 1);
          if (lastPage !== query.page) {
            clamped = true;
            setQuery(prev => ({ ...prev, page: lastPage }));
            return;
          }
        }
        setData(res.data);
      } catch (err) {
        if (active) setLoadError(extractErrorMessage(err));
      } finally {
        if (active && !clamped) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [query]);

  function runSearch(next) {
    setLoading(true);
    setLoadError('');
    setQuery(next);
  }

  function applyFilters(next) {
    setFilters(next);
    runSearch(next);
  }

  const handleSearchSubmit = () => {
    const updated = { ...filters, page: 0 };
    applyFilters(updated);
  };

  const resetFilters = () => {
    const clean = { code: '', customerName: '', categoryId: '', status: '', page: 0, size: 10 };
    applyFilters(clean);
  };


 return <div className="space-y-6"><PageHeading title="Phiếu sửa chữa" description="Tra cứu yêu cầu, tiếp nhận thiết bị và cập nhật tiến độ xử lý."/>
  <form noValidate onSubmit={validateSearch(handleSearchSubmit)} className="card filter-panel"><div className="filter-grid">
   <div><label className="field-label" htmlFor="request-code">Mã phiếu</label><input id="request-code" className="input-field font-mono" value={filters.code} maxLength={100} {...registerSearch('code',{maxLength:{value:100,message:'Mã phiếu tối đa 100 ký tự'},onChange:e=>setFilters({...filters,code:e.target.value})})} placeholder="REQ-…"/></div>
   <div><label className="field-label" htmlFor="request-customer">Khách hàng</label><input id="request-customer" className="input-field" value={filters.customerName} maxLength={100} {...registerSearch('customerName',{maxLength:{value:100,message:'Từ khóa khách hàng tối đa 100 ký tự'},onChange:e=>setFilters({...filters,customerName:e.target.value})})} placeholder="Tên, điện thoại hoặc serial"/></div>
   <div><label className="field-label" htmlFor="request-category">Loại thiết bị</label><select id="request-category" className="input-field" value={filters.categoryId} onChange={e=>applyFilters({...filters,categoryId:e.target.value,page:0})}><option value="">Tất cả loại</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
   <div><label className="field-label" htmlFor="request-status">Trạng thái</label><select id="request-status" className="input-field" value={filters.status} onChange={e=>applyFilters({...filters,status:e.target.value,page:0})}><option value="">Tất cả trạng thái</option>{[['PENDING','Chờ tiếp nhận'],['QUOTED','Chờ duyệt báo giá'],['IN_PROGRESS','Đang sửa chữa'],['COMPLETED','Đã sửa xong'],['DELIVERED','Đã bàn giao'],['CANCELLED','Đã từ chối']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
  </div>{Object.values(searchErrors).map((error,i)=><p className="field-error" key={i}>{error.message}</p>)}<div className="filter-actions"><span>Lọc theo một hoặc nhiều điều kiện.</span><div className="flex gap-2"><button type="button" onClick={resetFilters} className="btn-secondary"><RotateCcw size={16}/>Đặt lại</button><button type="submit" disabled={loading} className="btn-primary"><Search size={17}/>Tìm phiếu</button></div></div></form>
  <section className="card overflow-hidden"><header className="section-header"><h2 className="section-title">Danh sách phiếu</h2>{!loading && !loadError && <span className="text-sm text-stone-500"><strong className="font-mono text-ink-950">{data.totalElements}</strong> kết quả</span>}</header>
   {loadError?<ErrorState message={loadError} onRetry={()=>runSearch({...query})}/>:loading?<p className="p-10 text-stone-500" role="status">Đang tải phiếu…</p>:!data.content.length?<div className="p-10 text-center"><h3 className="section-title">Không tìm thấy phiếu phù hợp</h3><p className="section-caption">{data.totalElements > 0 ? 'Trang hiện tại không còn dữ liệu sau khi danh sách thay đổi.' : 'Thử thay đổi điều kiện hoặc đặt lại bộ lọc.'}</p><div className="mt-5 flex justify-center gap-2">{data.totalElements > 0 && <button onClick={()=>runSearch({...query,page:0})} className="btn-primary">Về trang đầu</button>}<button onClick={resetFilters} className="btn-secondary">Đặt lại bộ lọc</button></div></div>:<RequestList requests={data.content} technician/>}
   {!loading && !loadError && (data.totalPages > 1 || data.number > 0) && <footer className="pagination"><span>Trang {data.number+1} / {Math.max(1, data.totalPages)}</span><div className="flex gap-2"><button className="btn-secondary" disabled={data.number===0} onClick={()=>runSearch({...query,page:Math.max(0, Math.min(query.page - 1, Math.max(0, data.totalPages - 1)))})}><ChevronLeft size={16}/>Trước</button><button className="btn-secondary" disabled={data.number+1>=data.totalPages} onClick={()=>runSearch({...query,page:query.page+1})}>Sau<ChevronRight size={16}/></button></div></footer>}
  </section>
 </div>;
}
