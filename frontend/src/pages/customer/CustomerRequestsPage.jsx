import PageHeading from '../../components/PageHeading';
import { TableSkeleton } from '../../components/Skeleton';
import RequestList from '../../components/RequestList';
import {FileCheck2} from 'lucide-react';
import { ErrorState } from '../../components/Feedback';
import Modal from '../../components/Modal';
import AttachmentPicker from '../../components/AttachmentPicker';
import { attachmentApi } from '../../api/attachments';
import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Plus,
  ClipboardList,
  ArrowUpRight,
  X,
  AlertCircle,
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import { deviceApi, repairApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatDateTime, formatVND } from '../../utils/format';
import { StatusBadge, SeverityBadge } from '../../components/StatusBadge';

const STATUS_TABS = [
  { value: '', label: 'Tất cả phiếu' },
  { value: 'PENDING', label: 'Chờ tiếp nhận' },
  { value: 'QUOTED', label: 'Chờ duyệt giá' },
  { value: 'IN_PROGRESS', label: 'Đang sửa chữa' },
  { value: 'COMPLETED', label: 'Đã sửa xong' },
  { value: 'DELIVERED', label: 'Đã bàn giao' },
  { value: 'CANCELLED', label: 'Đã từ chối' },
];

export default function CustomerRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [requestRevision, setRequestRevision] = useState(0);
  const [requestResult, setRequestResult] = useState(null);
  const [deviceRevision, setDeviceRevision] = useState(0);
  const [deviceResult, setDeviceResult] = useState(null);
  const [preferredDevice, setPreferredDevice] = useState('');
  const currentRequests = requestResult?.status === statusFilter && requestResult.revision === requestRevision ? requestResult : null;
  const currentDevices = deviceResult?.revision === deviceRevision ? deviceResult : null;
  const requests = currentRequests?.items || [];
  const devices = currentDevices?.items || [];
  const loading = !currentRequests;
  const loadError = currentRequests?.error;

  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    let active = true;
    repairApi.getMy(statusFilter || undefined).then(({data}) => {
      if (active) setRequestResult({ status: statusFilter, revision: requestRevision, items: data });
    }).catch(err => {
      if (active) setRequestResult({ status: statusFilter, revision: requestRevision, error: extractErrorMessage(err) });
    });
    return () => { active = false; };
  }, [statusFilter, requestRevision]);

  useEffect(() => {
    let active = true;
    deviceApi.getMy().then(({data}) => {
      if (active) setDeviceResult({ revision: deviceRevision, items: data });
    }).catch(err => {
      if (active) setDeviceResult({ revision: deviceRevision, error: extractErrorMessage(err) });
    });
    return () => { active = false; };
  }, [deviceRevision]);

  const preDeviceId = searchParams.get('newDeviceId');
  useEffect(() => {
    if (!preDeviceId) return;
    setPreferredDevice(preDeviceId);
    reset({ deviceId: '', severity: 'MEDIUM', issueDescription: '', attachments: [] });
    setModalError('');
    setModalOpen(true);
    setSearchParams(params => {
      const next = new URLSearchParams(params);
      next.delete('newDeviceId');
      return next;
    }, { replace: true });
  }, [preDeviceId, reset, setSearchParams]);

  useEffect(() => {
    if (!modalOpen || !currentDevices?.items) return;
    const selected = currentDevices.items.find(device => !device.openRequestCode &&
      (!preferredDevice || String(device.id) === preferredDevice));
    setValue('deviceId', selected ? String(selected.id) : '');
  }, [modalOpen, currentDevices, preferredDevice, setValue]);

  const availableDevice = devices.find(device => !device.openRequestCode);
  const openCreateModal = () => {
    setPreferredDevice('');
    setModalError('');
    reset({ deviceId: '', severity: 'MEDIUM', issueDescription: '', attachments: [] });
    setModalOpen(true);
  };

  const onSubmit = async (form) => {
    setModalError('');
    if (!devices.some(device => !device.openRequestCode && String(device.id) === String(form.deviceId))) {
      setModalError('Vui lòng chọn thiết bị có thể gửi yêu cầu.');
      return;
    }
    setUploadProgress(null);
    try {
      const payload = {
        deviceId: Number(form.deviceId),
        severity: form.severity,
        issueDescription: form.issueDescription,
      };
      if (form.attachments?.length) {
        setUploadProgress(0);
        await attachmentApi.createRequest(payload, form.attachments, event => {
          if (event.total) setUploadProgress(Math.min(100, Math.round(event.loaded * 100 / event.total)));
        });
      } else {
        await repairApi.create(payload);
      }
      setDeviceRevision(value => value + 1);
      toast.success('Đã gửi yêu cầu sửa chữa thành công!');
      setModalOpen(false);
      setRequestRevision(value => value + 1);
    } catch (err) {
      setModalError(extractErrorMessage(err));
      if (['OPEN_REQUEST_EXISTS', 'NOT_FOUND'].includes(err.response?.data?.error)) {
        setPreferredDevice(String(form.deviceId));
        setValue('deviceId', '');
        setDeviceRevision(value => value + 1);
        setRequestRevision(value => value + 1);
      }
    } finally {
      setUploadProgress(null);
    }
  };


 return (<div className="space-y-6"><PageHeading title="Yêu cầu sửa chữa" description="Theo dõi từng lần sửa chữa và phản hồi báo giá từ kỹ thuật viên."><button onClick={openCreateModal} className="btn-primary"><Plus size={17}/>Gửi yêu cầu mới</button></PageHeading>
  {requests.some(r => r.status === 'IN_PROGRESS' && r.costs?.approval === 'PENDING_APPROVAL') &&
    <div className="attention-note"><FileCheck2 size={21}/><p>Có chi phí phát sinh đang chờ bạn duyệt. Mở phiếu để kiểm tra linh kiện và tổng tiền.</p></div>}
  {requests.some(r=>r.status==='QUOTED')&&<div className="attention-note"><FileCheck2 size={21}/><p>Bạn có <strong>{requests.filter(r=>r.status==='QUOTED').length} báo giá</strong> đang chờ phản hồi. Mở phiếu để xem chẩn đoán và quyết định sửa chữa.</p></div>}
  <section className="card overflow-hidden"><header className="section-header"><h2 className="section-title">Lịch sử yêu cầu <span className="count-label">{loading || loadError ? '…' : requests.length}</span></h2><div className="request-filter"><label htmlFor="my-status" className="sr-only">Lọc theo trạng thái</label><select id="my-status" className="input-field" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{STATUS_TABS.map(t=><option value={t.value} key={t.value}>{t.label}</option>)}</select></div></header>
   {loadError?<ErrorState message={loadError} onRetry={()=>setRequestRevision(value => value + 1)}/>:loading?<TableSkeleton rows={4} columns={5} label="Đang tải yêu cầu…"/>:requests.length?<RequestList requests={requests}/>:<div className="empty-panel"><ClipboardList size={32} strokeWidth={1.3}/><h3>{statusFilter?'Chưa có yêu cầu ở trạng thái này':'Bạn chưa gửi yêu cầu sửa chữa'}</h3><p>{statusFilter?'Chọn trạng thái khác để xem lịch sử sửa chữa.':'Chọn thiết bị và mô tả tình trạng để kỹ thuật viên tiếp nhận.'}</p>{statusFilter?<button className="btn-secondary" onClick={()=>setStatusFilter('')}>Xem tất cả phiếu</button>:<button className="btn-primary" onClick={openCreateModal}>Gửi yêu cầu đầu tiên</button>}</div>}
  </section>
      {/* Modal Create Repair Request */}
      {modalOpen && (
        <Modal label="Gửi yêu cầu sửa chữa" onClose={() => setModalOpen(false)} busy={isSubmitting}>
          <div className="card w-full max-w-lg p-6 sm:p-8 shadow-floating ">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h2 className="text-lg font-semibold text-stone-900">Gửi yêu cầu sửa chữa mới</h2>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Đóng biểu mẫu" disabled={isSubmitting} className="icon-button"
              >
                <X className="h-5 w-5" aria-label="Đóng" />
              </button>
            </div>

            {modalError && (
              <div role="alert" className="mt-4 flex items-start gap-3 rounded-2xl border border-stone-200 bg-terracotta-600/5 p-3.5 text-xs font-semibold text-ink-950 ">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-950" />
                <span>{modalError}</span>
              </div>
            )}

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="deviceId" className="field-label">Chọn thiết bị cần sửa chữa *</label>
                {!currentDevices ? <p role="status" className="text-sm text-stone-600">Đang tải thiết bị…</p>
                  : currentDevices.error ? <ErrorState message={currentDevices.error} onRetry={() => setDeviceRevision(value => value + 1)} />
                  : devices.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-stone-200 bg-terracotta-600/5 p-4 text-xs text-ink-950">
                    Bạn cần đăng ký thiết bị trước khi gửi yêu cầu. <Link to="/customer/devices" className="text-link">Đến thiết bị của tôi</Link>
                  </div>
                ) : (
                  <>
                    <select id="deviceId"
                      className="input-field"
                      aria-invalid={!!errors.deviceId}
                      {...register('deviceId', { required: 'Vui lòng chọn thiết bị' })}
                    >
                      <option value="">Chọn thiết bị</option>
                      {devices.map((d) => (
                        <option key={d.id} value={d.id} disabled={!!d.openRequestCode}>
                          {d.deviceName} (SN: {d.serialNumber}) — {d.openRequestCode ? 'Đang có phiếu ' + d.openRequestCode : (d.underWarranty ? 'Còn BH' : 'Hết BH')}
                        </option>
                      ))}
                    </select>
                    {errors.deviceId && <p className="field-error">{errors.deviceId.message}</p>}
                    {!availableDevice && (
                      <p className="mt-2 text-xs text-stone-600">
                        Tất cả thiết bị của bạn hiện đều đang có phiếu sửa chữa chưa kết thúc.
                      </p>
                    )}
                  </>
                )}
              </div>

              <div>
                <label htmlFor="severity" className="field-label">Mức độ khẩn cấp *</label>
                <select id="severity" className="input-field" {...register('severity', { required: true })}>
                  <option value="LOW">Nhẹ (Chưa ảnh hưởng lớn tới công việc)</option>
                  <option value="MEDIUM">Trung bình (Lỗi chập chờn / suy giảm hiệu năng)</option>
                  <option value="HIGH">Nặng (Không thể sử dụng bình thường)</option>
                  <option value="CRITICAL">Nghiêm trọng (Hỏng nguồn, sập máy, mất dữ liệu)</option>
                </select>
              </div>

              <div>
                <label htmlFor="issueDescription" className="field-label">Mô tả chi tiết tình trạng lỗi gặp phải *</label>
                <textarea id="issueDescription"
                  rows={4}
                  placeholder="Mô tả cụ thể hiện tượng: màn hình bị sọc, máy không lên nguồn sau khi sạc, bàn phím liệt phím..."
                  className="input-field resize-none"
                  aria-invalid={!!errors.issueDescription}
                  {...register('issueDescription', { setValueAs: value => value?.trim(), required: 'Vui lòng mô tả lỗi thiết bị', minLength: {value: 10, message: 'Mô tả lỗi tối thiểu 10 ký tự'}, maxLength: {value: 5000, message: 'Mô tả lỗi tối đa 5000 ký tự'} })}
                />
                {errors.issueDescription && (
                  <p className="field-error">{errors.issueDescription.message}</p>
                )}
              </div>

              <AttachmentPicker control={control} trigger={trigger} disabled={isSubmitting} />
              {uploadProgress !== null && <div role="status" className="space-y-2 text-xs text-stone-600"><p>{uploadProgress < 100 ? `Đang tải tệp lên: ${uploadProgress}%` : 'Đã tải lên, đang lưu phiếu…'}</p><progress className="h-2 w-full accent-terracotta-600" max="100" value={uploadProgress} aria-label="Tiến độ tải tệp" /></div>}

              <div className="flex flex-wrap justify-end gap-3 border-t border-stone-100 pt-5">
                <button type="button" disabled={isSubmitting} onClick={() => setModalOpen(false)} className="btn-secondary">
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !availableDevice}
                  aria-busy={isSubmitting}
                  className="btn-primary "
                >
                  {isSubmitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu sửa chữa'}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
