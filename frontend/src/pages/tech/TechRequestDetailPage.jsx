import RepairCosts from '../../components/RepairCosts';
import RepairAttachments from '../../components/RepairAttachments';
import { DetailSkeleton } from '../../components/Skeleton';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  Laptop,
  User,
  Wrench,
  FileCheck2,
  CheckCircle2,
  PackageCheck,
  AlertCircle,
  Copy,
  Clock,
  Send,
  Sparkles,
  ShieldCheck,
  Phone,
  Mail,
  Hash,
} from 'lucide-react';
import { repairApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, shouldRefreshRepairDetail } from '../../api/axiosClient';
import { formatDate, formatDateTime, formatVND, QUOTE_STATUS_META } from '../../utils/format';
import { StatusBadge, SeverityBadge, WarrantyBadge } from '../../components/StatusBadge';
import RepairTimeline from '../../components/RepairTimeline';

export default function TechRequestDetailPage() {
  const { id } = useParams();
  return <TechRequestDetail key={id} id={id} />;
}

function TechRequestDetail({ id }) {
  const toast = useToast();
  const [req, setReq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const {register:registerStatus,handleSubmit:submitStatus,reset:resetStatus,formState:{errors:statusErrors}}=useForm({defaultValues:{statusNote:''}});
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [partsBusy, setPartsBusy] = useState(false);
  const [partsDirty, setPartsDirty] = useState(false);
  const needsApproval = ['PENDING_APPROVAL', 'REJECTED'].includes(req?.costs?.approval);
  const blockCompletion = partsBusy || partsDirty || needsApproval;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const loadDetail = async () => {
    setPartsDirty(false);
    setLoading(true);
    setError('');
    try {
      const res = await repairApi.getDetail(id);
      setReq(res.data);
      if (res.data.status !== req?.status) resetStatus({ statusNote: '' });
      const isUnder = res.data.device?.underWarranty;
      reset({
        inspectionResult: res.data.inspectionResult || '',
        rootCause: res.data.rootCause || '',
        warrantyStatus: res.data.warrantyStatus || (isUnder ? 'IN_WARRANTY' : 'OUT_OF_WARRANTY'),
        estimatedCost: res.data.estimatedCost ?? '',
        note: '',
      });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const watchWarrantyStatus = watch('warrantyStatus');

  const onSubmitQuote = async (form) => {
    try {
      const res = await repairApi.submitQuote(req.id, {
        inspectionResult: form.inspectionResult,
        rootCause: form.rootCause,
        warrantyStatus: form.warrantyStatus,
        estimatedCost: Number(form.estimatedCost),
        note: form.note,
      });
      setReq(res.data);
      toast.success('Đã gửi báo giá thành công! Đang chờ khách hàng phản hồi.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
      if (shouldRefreshRepairDetail(err)) await loadDetail();
    }
  };

  const handleAdvanceStatus = async (nextStatus, {statusNote}) => {
    if (nextStatus === 'COMPLETED' && blockCompletion) return;
    if (statusNote.trim().length < 3) { toast.error('Vui lòng ghi kết quả sửa chữa hoặc bàn giao (ít nhất 3 ký tự).'); return; }
    setUpdatingStatus(true);
    try {
      const res = await repairApi.updateStatus(req.id, {
        status: nextStatus,
        expectedCostVersion: req.costs?.version,
        note: statusNote,
      });
      setReq(res.data);
      resetStatus({statusNote:''});
      toast.success(
        nextStatus === 'COMPLETED'
          ? 'Đã cập nhật phiếu sang trạng thái ĐÃ SỬA XONG!'
          : 'Đã xác nhận BÀN GIAO THIẾT BỊ cho khách hàng!'
      );
    } catch (err) {
      toast.error(extractErrorMessage(err));
      if (shouldRefreshRepairDetail(err)) await loadDetail();
    } finally {
      setUpdatingStatus(false);
    }
  };

  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.info(`Đã sao chép ${label}: ${text}`);
    } catch {
      toast.error('Không thể sao chép. Vui lòng chọn và sao chép thủ công.');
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
        <Link to="/tech/requests" className="btn-secondary mt-6">
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách phiếu
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Top Header Bar */}
      <div className="detail-heading">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/tech/requests"
            aria-label="Quay lại danh sách phiếu" className="icon-button border border-stone-200 bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-xl sm:text-2xl font-semibold text-stone-900">{req.requestCode}</h1>
              <StatusBadge status={req.status} />
            </div>
            <p className="mt-1 font-mono text-xs text-stone-500">
              Gửi lúc: {formatDateTime(req.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          
          <SeverityBadge severity={req.severity} />
        </div>
      </div>

      <div className="detail-grid">
        {/* Left 2 Columns */}
        <div className="space-y-6 min-w-0">
          {/* Customer & Device Information */}
          <div className="card p-6 ">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Customer Box */}
              <div className="detail-identity">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 mb-3">
                  <User className="h-4 w-4 text-ink-950" /> Thông tin khách hàng
                </div>
                <div className="space-y-2 text-sm">
                  <div className="font-semibold text-stone-900 text-base">{req.customerName}</div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-xs text-stone-600">
                      <Phone className="h-3 w-3 text-stone-400" />
                      {req.customerPhone}
                    </span>
                    <button
                      onClick={() => copyToClipboard(req.customerPhone, 'SĐT')}
                      className="text-[11px] font-semibold text-ink-950 hover:underline"
                    >
                      Sao chép
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-stone-500">
                    <Mail className="h-3 w-3 text-stone-400" />
                    {req.customerEmail}
                  </div>
                </div>
              </div>

              {/* Device Box */}
              <div className="detail-identity">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
                    <Laptop className="h-4 w-4 text-ink-950" /> Thiết bị sửa chữa
                  </div>
                  <WarrantyBadge underWarranty={req.device?.underWarranty} />
                </div>
                <div className="space-y-2 text-sm">
                  <div className="font-semibold text-stone-900 text-base">{req.device?.deviceName}</div>
                  <div className="text-xs text-stone-600">
                    {req.device?.brandName} • {req.device?.categoryName} (Model: {req.device?.model})
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-2 border border-stone-200/80">
                    <span className="font-mono text-xs font-bold text-stone-800">
                      SN: {req.device?.serialNumber}
                    </span>
                    <button
                      onClick={() => copyToClipboard(req.device?.serialNumber, 'Số Serial')}
                      className="text-[11px] font-semibold text-ink-950 hover:underline"
                    >
                      Sao chép
                    </button>
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Hạn bảo hành: <span className="font-mono font-medium">{formatDate(req.device?.warrantyEndDate)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer's Reported Issue */}
            <div className="mt-5 border-t border-stone-100 pt-4">
              <span className="field-label">Mô tả tình trạng lỗi từ khách hàng</span>
              <div className="mt-1 rounded-xl bg-stone-50 p-4 text-xs sm:text-sm leading-relaxed text-stone-800 border border-stone-100">
                {req.issueDescription}
              </div>
            </div>
          </div>

          {/* Workbench Stage 1: PENDING -> Inspection & Quotation */}
          <RepairAttachments requestId={req.id} />
          {req.status === 'PENDING' && (
            <div className="card p-6 workbench">
              <div className="flex items-center gap-2.5 text-base font-semibold text-stone-900 border-b border-stone-100 pb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-terracotta-600/5 text-ink-950">
                  <Wrench className="h-4 w-4" />
                </div>
                Kiểm tra & báo giá
              </div>
              <p className="mt-2 text-xs text-stone-500">
                Nhập chi tiết chẩn đoán lỗi phần cứng/phần mềm và mức giá dự kiến để khách hàng duyệt online.
              </p>

              <form noValidate onSubmit={handleSubmit(onSubmitQuote)} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="inspectionResult" className="field-label">Kết quả kiểm tra kỹ thuật *</label>
                  <textarea id="inspectionResult"
                    rows={3}
                    placeholder="VD: Kiểm tra đo đạc phát hiện chập tụ đường nguồn màn hình, ngoại quan máy đẹp..."
                    className="input-field"
                    {...register('inspectionResult', { setValueAs: value => value?.trim(), required: 'Vui lòng nhập kết quả kiểm tra', minLength: {value:10,message:'Nhập ít nhất 10 ký tự'}, maxLength: {value:5000,message:'Tối đa 5000 ký tự'} })}
                  />
                  {errors.inspectionResult && (
                    <p className="mt-1 text-xs font-semibold text-ink-950">{errors.inspectionResult.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="rootCause" className="field-label">Nguyên nhân lỗi *</label>
                  <textarea id="rootCause"
                    rows={2}
                    placeholder="VD: Do rơi rớt hoặc xung đột linh kiện IC hiển thị..."
                    className="input-field"
                    {...register('rootCause', { setValueAs: value => value?.trim(), required: 'Vui lòng xác định nguyên nhân lỗi', minLength: {value:3,message:'Nhập ít nhất 3 ký tự'}, maxLength: {value:2000,message:'Tối đa 2000 ký tự'} })}
                  />
                  {errors.rootCause && (
                    <p className="mt-1 text-xs font-semibold text-ink-950">{errors.rootCause.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="warrantyStatus" className="field-label">Trạng thái bảo hành áp dụng *</label>
                    <select id="warrantyStatus"
                      className="input-field"
                      {...register('warrantyStatus', { required: true })}
                    >
                      <option value="IN_WARRANTY" disabled={!req.device?.underWarranty}>Áp dụng bảo hành</option>
                      <option value="OUT_OF_WARRANTY">Không áp dụng bảo hành</option>
                    </select>
                    {!req.device?.underWarranty && <p className="text-xs text-stone-600">Thiết bị đã hết thời hạn bảo hành.</p>}
                  </div>

                  <div>
                    <label htmlFor="estimatedCost" className="field-label">Tiền công dự kiến (VNĐ, chưa gồm linh kiện) *</label>
                    <input id="estimatedCost"
                      type="number"
                      min="0"
                      step="0.01" max="9999999999.99"
                      placeholder="VD: 550000"
                      className="input-field font-mono font-bold"
                      aria-invalid={!!errors.estimatedCost}
                      aria-describedby={errors.estimatedCost ? 'estimated-cost-error' : undefined}
                      {...register('estimatedCost', {
                        required: 'Vui lòng nhập chi phí',
                        min: { value: 0, message: 'Chi phí không thể âm' }, max: {value:9999999999.99,message:'Chi phí không được vượt 9.999.999.999,99 VNĐ'},
                        validate: value => /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(value)
                          || 'Chi phí tối đa 2 chữ số thập phân.',
                      })}
                    />
                    {errors.estimatedCost && (
                      <p id="estimated-cost-error" className="mt-1 text-xs font-semibold text-ink-950">{errors.estimatedCost.message}</p>
                    )}
                    {watchWarrantyStatus === 'IN_WARRANTY' && (
                      <p className="mt-1 text-[11px] text-ink-950 font-medium">
                        Nhập 0 nếu bảo hành miễn phí toàn bộ, kể cả linh kiện.
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="note" className="field-label">Ghi chú kèm theo cho khách hàng</label>
                  <input id="note"
                    type="text"
                    placeholder="VD: Thời gian dự kiến hoàn thành trong 24h sau khi khách hàng đồng ý..."
                    className="input-field text-xs"
                    aria-invalid={!!errors.note}
                    {...register('note', {maxLength:{value:2000,message:'Ghi chú tối đa 2000 ký tự'}})} maxLength={2000}
                  />
                  {errors.note && <p className="field-error">{errors.note.message}</p>}
                </div>

                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="btn-primary py-3 px-6 ">
                    <Send className="h-4 w-4" />
                    {isSubmitting ? 'Đang gửi...' : 'Gửi báo giá'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Workbench Stage 2: QUOTED -> Waiting for Customer */}
          {req.status === 'QUOTED' && (
            <div className="card p-6 border-stone-200 bg-terracotta-600/5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-600 text-white ">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-stone-900">Đã gửi báo giá — Chờ khách hàng phản hồi</h3>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Khách hàng đang xem xét chi phí{' '}
                    <strong className="font-mono text-stone-900">{formatVND(req.estimatedCost)}</strong>. Sau khi khách
                    đồng ý, hệ thống sẽ tự động chuyển sang trạng thái <strong>Đang sửa chữa</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          <RepairCosts req={req} onChange={setReq} busy={updatingStatus || partsBusy}
            setBusy={setPartsBusy} onDirty={setPartsDirty} reload={loadDetail} />

          {/* Workbench Stage 3: IN_PROGRESS -> Advance to COMPLETED */}
          {req.status === 'IN_PROGRESS' && (
            <div className="card p-6 border-stone-200 bg-terracotta-600/5 ">
              <div className="flex items-center gap-2.5 text-base font-semibold text-stone-900 border-b border-stone-200/80 pb-3">
                <Wrench className="h-5 w-5 text-ink-950" />
                Tiến trình Sửa chữa — Cập nhật hoàn tất
              </div>
              <p className="mt-2 text-xs text-stone-600">
                Khi kỹ thuật viên đã thay thế linh kiện và test ổn định, bấm xác nhận hoàn tất để chuyển sang trạng thái
                sẵn sàng bàn giao.
              </p>

              <div className="mt-4 space-y-3">
                <label className="field-label" htmlFor="status-note">Ghi chú kết quả xử lý</label><input id="status-note"
                  type="text"
                  aria-label="Ghi chú kết quả xử lý" maxLength={2000} aria-invalid={!!statusErrors.statusNote}
                  {...registerStatus('statusNote',{required:'Vui lòng ghi kết quả xử lý',validate:v=>v.trim().length>=3||'Ghi chú cần ít nhất 3 ký tự',maxLength:{value:2000,message:'Ghi chú tối đa 2000 ký tự'}})}
                  placeholder="Ghi chú hoàn thành: Đã thay linh kiện, test 24h chức năng hoạt động tốt..."
                  className="input-field text-xs"
                />
                {statusErrors.statusNote&&<p className="field-error" role="alert">{statusErrors.statusNote.message}</p>}
                {partsDirty && <p role="alert" className="field-error">Hãy lưu hoặc hủy thay đổi linh kiện trước khi xác nhận sửa xong.</p>}
                {needsApproval && <p className="text-sm text-stone-700">Chưa thể hoàn tất khi chi phí phát sinh chưa được duyệt.</p>}
                <button
                  type="button"
                  disabled={updatingStatus || blockCompletion}
                  aria-busy={updatingStatus}
                  onClick={submitStatus(form=>handleAdvanceStatus('COMPLETED',form))}
                  className="btn-success py-2.5 px-5 "
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {updatingStatus ? 'Đang cập nhật...' : 'Xác nhận đã sửa xong'}
                </button>
              </div>
            </div>
          )}

          {/* Workbench Stage 4: COMPLETED -> Advance to DELIVERED */}
          {req.status === 'COMPLETED' && (
            <div className="card p-6 border-stone-200 bg-terracotta-600/5 ">
              <div className="flex items-center gap-2.5 text-base font-semibold text-stone-900 border-b border-stone-200/80 pb-3">
                <PackageCheck className="h-5 w-5 text-ink-950" />
                Bàn giao thiết bị cho khách hàng
              </div>
              <p className="mt-2 text-xs text-stone-600">
                Khách hàng đã nhận lại máy và phiếu bảo hành sửa chữa. Xác nhận bàn giao để kết thúc quy trình.
              </p>

              <div className="mt-4 space-y-3">
                <label className="field-label" htmlFor="status-note">Ghi chú kết quả xử lý</label><input id="status-note"
                  type="text"
                  aria-label="Ghi chú kết quả xử lý" maxLength={2000} aria-invalid={!!statusErrors.statusNote}
                  {...registerStatus('statusNote',{required:'Vui lòng ghi kết quả xử lý',validate:v=>v.trim().length>=3||'Ghi chú cần ít nhất 3 ký tự',maxLength:{value:2000,message:'Ghi chú tối đa 2000 ký tự'}})}
                  placeholder="Ghi chú bàn giao: Khách hàng đã kiểm tra máy tại quầy và nhận máy..."
                  className="input-field text-xs"
                />
                {statusErrors.statusNote&&<p className="field-error" role="alert">{statusErrors.statusNote.message}</p>}
                <button
                  type="button"
                  disabled={updatingStatus}
                  aria-busy={updatingStatus}
                  onClick={submitStatus(form=>handleAdvanceStatus('DELIVERED',form))}
                  className="btn-primary py-2.5 px-5 "
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {updatingStatus ? 'Đang cập nhật...' : 'Xác nhận đã bàn giao'}
                </button>
              </div>
            </div>
          )}

          {/* Workbench Stage 5: Finished */}
          {(req.status === 'DELIVERED' || req.status === 'CANCELLED') && (
            <div className="card p-6 bg-stone-50/80 border-stone-200">
              <div className="flex flex-wrap items-center gap-3">
                <CheckCircle2
                  className={`h-6 w-6 ${req.status === 'DELIVERED' ? 'text-ink-950' : 'text-stone-500'}`}
                />
                <div>
                  <h3 className="text-base font-semibold text-stone-900">
                    Phiếu đã kết thúc quy trình ({req.status === 'DELIVERED' ? 'Đã bàn giao' : 'Đã từ chối sửa chữa'})
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Toàn bộ nhật ký và báo giá đã được lưu trữ an toàn trong cơ sở dữ liệu.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Quotation Summary & Timeline */}
        <div className="space-y-6 min-w-0">
          {/* Quote Details Card */}
          <div className="card p-6 ">
            <h2 className="section-title mb-4 flex items-center justify-between">
              <span>Báo giá dịch vụ</span>
              <FileCheck2 className="h-4 w-4 text-ink-950" />
            </h2>

            <div className="space-y-3">
              <div className="rounded-xl bg-stone-50 p-4 border border-stone-100">
                <span className="text-xs text-stone-500 font-medium">Báo giá ban đầu</span>
                <div className="mt-1 font-mono text-2xl font-semibold text-stone-900 tabular-nums">
                  {req.estimatedCost !== null ? formatVND(req.estimatedCost) : 'Chưa báo giá'}
                </div>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-stone-100 text-xs">
                <span className="text-stone-500">Tình trạng báo giá:</span>
                <span className="font-bold text-stone-800">
                  {QUOTE_STATUS_META[req.quoteStatus]?.label || req.quoteStatus}
                </span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-stone-100 text-xs">
                <span className="text-stone-500">Kỹ thuật viên phụ trách:</span>
                <span className="font-bold text-stone-800">{req.technicianName || 'Chưa phân công'}</span>
              </div>

              {req.inspectionResult && (
                <div className="pt-2 text-xs">
                  <span className="text-stone-500 font-semibold block mb-1">Kết quả kiểm tra:</span>
                  <p className="whitespace-pre-wrap break-words text-stone-700 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                    {req.inspectionResult}
                  </p>
                </div>
              )}
              {req.rootCause && (
                <div className="text-xs">
                  <span className="text-stone-500 font-semibold block mb-1">Nguyên nhân lỗi</span>
                  <p className="whitespace-pre-wrap break-words text-stone-700 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                    {req.rootCause}
                  </p>
                </div>
              )}
              {req.warrantyStatus && (
                <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <span className="text-stone-500">Kết luận bảo hành cho lần sửa này</span>
                  <WarrantyBadge status={req.warrantyStatus} />
                </div>
              )}
            </div>
          </div>

          {/* Audit History Timeline */}
          <div className="card p-6 ">
            <h2 className="section-title mb-5 flex items-center justify-between">
              <span>Lịch sử trạng thái</span>
              <Clock className="h-4 w-4 text-ink-950" />
            </h2>
            <RepairTimeline logs={req.statusLogs || []} />
          </div>
        </div>
      </div>
    </div>
  );
}
