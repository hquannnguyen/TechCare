import RepairCosts from '../../components/RepairCosts';
import RepairAttachments from '../../components/RepairAttachments';
import { DetailSkeleton } from '../../components/Skeleton';
import {useForm} from 'react-hook-form';
import { useConfirm } from '../../components/ConfirmProvider';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileText,
  Laptop,
  AlertCircle,
  Wrench,
  Clock,
  ShieldCheck,
  Send,
  Sparkles,
  Phone,
  Hash,
  Calendar,
} from 'lucide-react';
import { repairApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, shouldRefreshRepairDetail } from '../../api/axiosClient';
import { formatDate, formatDateTime, formatVND, QUOTE_STATUS_META } from '../../utils/format';
import { StatusBadge, SeverityBadge, WarrantyBadge } from '../../components/StatusBadge';
import RepairTimeline from '../../components/RepairTimeline';

export default function CustomerRequestDetailPage() {
  const { id } = useParams();
  return <CustomerRequestDetail key={id} id={id} />;
}

function CustomerRequestDetail({ id }) {
  const confirm = useConfirm();
  const toast = useToast();
  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const {register,handleSubmit,reset,formState:{errors}}=useForm({defaultValues:{note:''}});
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await repairApi.getDetail(id);
      setReq(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải chi tiết phiếu sửa chữa.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleQuoteDecision = async (action, {note}) => {
    const isAccept = action === 'ACCEPT';
    const label = isAccept
      ? 'ĐỒNG Ý chi phí báo giá và yêu cầu bắt đầu sửa chữa'
      : 'TỪ CHỐI báo giá và yêu cầu hủy phiếu';

    if (!await confirm(`${req.requestCode} — ${formatVND(req.estimatedCost)}\nXác nhận bạn chọn: ${label}?`)) return;

    setSubmitting(true);
    try {
      const res = await repairApi.respondQuote(req.id, { action, note });
      setReq(res.data);
      reset({note:''});
      toast.success(
        isAccept
          ? 'Đã đồng ý báo giá thành công! Yêu cầu đã được chuyển cho kỹ thuật viên.'
          : 'Đã từ chối báo giá. Yêu cầu sửa chữa đã kết thúc.'
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
      if (shouldRefreshRepairDetail(err)) await loadDetail();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DetailSkeleton />
    );
  }

  if (error || !req) {
    return (
      <div className="card p-12 text-center font-sans max-w-lg mx-auto">
        <AlertCircle className="mx-auto h-12 w-12 text-ink-950" />
        <p className="mt-4 text-base font-bold text-stone-900">{error || 'Không tìm thấy phiếu sửa chữa'}</p>
        <Link to="/customer/requests" className="btn-secondary mt-6">
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách yêu cầu
        </Link>
      </div>
    );
  }

  const isQuotedAndWaiting = req.status === 'QUOTED' && req.quoteStatus === 'PENDING_APPROVAL';


 return <div className="space-y-6"><header className="detail-heading"><div className="flex items-start gap-3"><Link className="icon-button border border-stone-200 bg-white" to="/customer/requests" aria-label="Quay lại danh sách yêu cầu"><ArrowLeft size={18}/></Link><div><div className="flex flex-wrap items-center gap-3"><h1 className="font-mono tabular-nums">{req.requestCode}</h1><StatusBadge status={req.status}/></div><p className="code-text text-stone-500 mt-2">Gửi lúc {formatDateTime(req.createdAt)}</p></div></div><SeverityBadge severity={req.severity}/></header>
  <div className="detail-grid customer-detail-grid"><div className="space-y-6 min-w-0">
   {isQuotedAndWaiting&&<section className="card quote-decision"><header><div><h2>Báo giá đang chờ bạn</h2><p>{req.warrantyStatus === 'IN_WARRANTY' && req.estimatedCost === 0
          ? 'Bảo hành miễn phí. Bạn không phải trả tiền linh kiện.'
          : 'Bạn sẽ được duyệt riêng phần chi phí vượt báo giá này.'}</p></div><div className="quote-amount"><span>Báo giá ban đầu</span><strong>{formatVND(req.estimatedCost)}</strong><WarrantyBadge status={req.warrantyStatus}/></div></header>
    <dl className="diagnosis"><div><dt>Kết quả kiểm tra</dt><dd>{req.inspectionResult}</dd></div><div><dt>Nguyên nhân lỗi</dt><dd>{req.rootCause}</dd></div></dl>
    <div className="quote-response"><label htmlFor="response-note" className="field-label">Lời nhắn phản hồi <span className="optional-label">Không bắt buộc</span></label><textarea id="response-note" rows={2} className="input-field" placeholder="Ghi chú thêm cho kỹ thuật viên…" {...register('note',{maxLength:{value:2000,message:'Lời nhắn tối đa 2000 ký tự'}})}/>{errors.note&&<p className="field-error">{errors.note.message}</p>}<p className="quote-explanation">Đồng ý để bắt đầu sửa chữa. Nếu từ chối, yêu cầu này sẽ kết thúc.</p><div className="quote-buttons"><button disabled={submitting} aria-busy={submitting} className="btn-primary" onClick={handleSubmit(form=>handleQuoteDecision('ACCEPT',form))}><CheckCircle2 size={17}/>{submitting?'Đang xử lý…':'Đồng ý báo giá'}</button><button disabled={submitting} className="btn-secondary" onClick={handleSubmit(form=>handleQuoteDecision('REJECT',form))}><XCircle size={17}/>Từ chối sửa chữa</button></div></div>
   </section>}
   <section className="card p-6"><header className="flex items-center justify-between gap-3 mb-5"><h2 className="section-title">Thiết bị & tình trạng lỗi</h2><Laptop size={19} className="text-stone-500"/></header><div className="customer-device-detail"><div><h3>{req.device?.deviceName}</h3><p>{req.device?.brandName} · {req.device?.categoryName}</p><p className="code-text mt-2">Model: {req.device?.model}</p></div><div><p className="code-text">{req.device?.serialNumber}</p><div className="mt-2"><WarrantyBadge underWarranty={req.device?.underWarranty}/></div><p className="code-text mt-2">Đến {formatDate(req.device?.warrantyEndDate)}</p></div></div><div className="issue-report"><h3>Mô tả lỗi đã gửi</h3><p>{req.issueDescription}</p></div></section>
   <RepairAttachments requestId={req.id} />
   <RepairCosts req={req} onDecision={setReq} reload={loadDetail} />
   {!isQuotedAndWaiting&&<section className="card p-6"><h2 className="section-title mb-5">Chẩn đoán & báo giá</h2>{req.quoteStatus==='NOT_QUOTED'?<div className="waiting-message"><Clock size={21}/><div><h3>Đang chờ kiểm tra</h3><p>Kết quả kiểm tra và báo giá sẽ xuất hiện tại đây sau khi kỹ thuật viên tiếp nhận.</p></div></div>:<><dl className="diagnosis"><div><dt>Kết quả kiểm tra</dt><dd>{req.inspectionResult}</dd></div><div><dt>Nguyên nhân lỗi</dt><dd>{req.rootCause}</dd></div></dl><div className="quote-summary"><div><span>Tình trạng báo giá</span><p>{QUOTE_STATUS_META[req.quoteStatus]?.label||req.quoteStatus}</p><WarrantyBadge status={req.warrantyStatus}/></div><div><span>Báo giá ban đầu</span><strong className="font-mono tabular-nums">{formatVND(req.estimatedCost)}</strong></div></div></>}</section>}
  </div><aside className="space-y-6 min-w-0"><section className="card p-6"><h2 className="section-title mb-6">Tiến trình xử lý</h2><RepairTimeline logs={req.statusLogs||[]}/></section>{req.technicianName&&<div className="assigned-tech"><Wrench size={17}/><div><span>Kỹ thuật viên phụ trách</span><strong>{req.technicianName}</strong></div></div>}</aside></div>
 </div>;
}
