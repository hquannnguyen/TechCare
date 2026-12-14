import PageHeading from '../../components/PageHeading';
import PageLoading from '../../components/PageLoading';
import { ErrorState } from '../../components/Feedback';
import Modal from '../../components/Modal';
import { addWarrantyMonths, businessDateISO } from '../../utils/dates';
import { useConfirm } from '../../components/ConfirmProvider';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  Plus,
  Laptop,
  Pencil,
  Trash2,
  Wrench,
  Search,
  Calendar,
  Hash,
  X,
  AlertCircle,
  Copy,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { brandApi, categoryApi, deviceApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatDate } from '../../utils/format';
import { WarrantyBadge } from '../../components/StatusBadge';

export default function CustomerDevicesPage() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const toast = useToast();
  const [devices, setDevices] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [keyword, setKeyword] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [modalError, setModalError] = useState('');
  const [refreshRequired, setRefreshRequired] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [useSuggestedWarranty, setUseSuggestedWarranty] = useState(true);
  const conflictAlert = useRef(null);

  useEffect(() => {
    if (refreshRequired && modalError) conflictAlert.current?.focus();
  }, [modalError, refreshRequired]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm();

  const fetchDeviceData = async () => {
    const [devRes, brandRes, catRes] = await Promise.all([
      deviceApi.getMy(),
      brandApi.getAll(),
      categoryApi.getAll(),
    ]);
    setDevices(devRes.data);
    setBrands(brandRes.data);
    setCategories(catRes.data);
    return devRes.data;
  };

  const loadData = async () => {
    setLoading(true);
    setLoadError('');
    try {
      await fetchDeviceData();
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const watchPurchaseDate = watch('purchaseDate');
  const watchCategoryId = watch('categoryId');
  const selectedCategory = categories.find((category) => String(category.id) === String(watchCategoryId));
  const suggestedWarranty = watchPurchaseDate && selectedCategory
    ? addWarrantyMonths(watchPurchaseDate, selectedCategory.defaultWarrantyMonths ?? 12)
    : '';

  useEffect(() => {
    if (modalOpen && !editing && useSuggestedWarranty) {
      setValue('warrantyEndDate', suggestedWarranty);
    }
  }, [modalOpen, editing, useSuggestedWarranty, suggestedWarranty, setValue]);

  const suggestWarrantyDate = () => {
    if (!suggestedWarranty) return;
    setUseSuggestedWarranty(true);
    setValue('warrantyEndDate', suggestedWarranty, { shouldValidate: true });
    toast.info(`Đã gợi ý hạn bảo hành (+${selectedCategory.defaultWarrantyMonths ?? 12} tháng theo danh mục tham khảo).`);
  };

  const openCreateModal = () => {
    setEditing(null);
    setUseSuggestedWarranty(true);
    setModalError('');
    setRefreshRequired(false);
    const today = businessDateISO();
    reset({
      deviceName: '',
      brandId: brands[0]?.id || '',
      categoryId: categories[0]?.id || '',
      model: '',
      serialNumber: '',
      purchaseDate: today,
      warrantyEndDate: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (device) => {
    setEditing(device);
    setModalError('');
    setRefreshRequired(false);
    reset({
      deviceName: device.deviceName,
      brandId: device.brandId,
      categoryId: device.categoryId,
      model: device.model,
      serialNumber: device.serialNumber,
      purchaseDate: device.purchaseDate,
      warrantyEndDate: device.warrantyEndDate,
    });
    setModalOpen(true);
  };

  const onSubmit = async (form) => {
    if (refreshRequired) return;
    setModalError('');
    if (form.purchaseDate > businessDateISO()) { setModalError('Ngày mua không được ở tương lai.'); return; }
    if (form.warrantyEndDate < form.purchaseDate) {
      setModalError('Ngày hết hạn bảo hành không được trước ngày mua.');
      return;
    }
    const payload = {
      ...form,
      brandId: Number(form.brandId),
      categoryId: Number(form.categoryId),
    };
    try {
      if (editing) {
        await deviceApi.update(editing.id, { ...payload, expectedVersion: editing.version });
        toast.success('Cập nhật thiết bị thành công!');
      } else {
        await deviceApi.create(payload);
        toast.success('Đã đăng ký thiết bị mới thành công!');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setModalError(extractErrorMessage(err));
      const code = err.response?.data?.error;
      if (editing && ['DEVICE_CHANGED', 'DEVICE_HAS_HISTORY', 'CONCURRENT_UPDATE', 'NOT_FOUND'].includes(code)) {
        setRefreshRequired(true);
      }
    }
  };

  const reloadEditedDevice = async () => {
    setReloading(true);
    try {
      const latest = (await fetchDeviceData()).find(device => device.id === editing.id);
      if (latest && !latest.hasRequests) {
        openEditModal(latest);
      } else {
        setModalOpen(false);
        toast.error(latest ? 'Thiết bị đã có lịch sử sửa chữa. Thông tin đã được khóa.' : 'Thiết bị này đã bị xóa.');
      }
    } catch (err) {
      setModalError(extractErrorMessage(err));
    } finally {
      setReloading(false);
    }
  };

  const handleDelete = async (device) => {
    if (!await confirm(`Bạn có chắc chắn muốn xóa thiết bị "${device.deviceName}" (Serial: ${device.serialNumber})?`))
      return;
    try {
      await deviceApi.remove(device.id);
      toast.success('Đã xóa thiết bị thành công.');
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const copySerial = async (sn) => {
    try {
      await navigator.clipboard.writeText(sn);
      toast.info(`Đã sao chép Serial: ${sn}`);
    } catch {
      toast.error('Không thể sao chép. Vui lòng chọn và sao chép thủ công.');
    }
  };

  const filtered = devices.filter((d) => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return true;
    return d.deviceName.toLowerCase().includes(kw) ||
      d.serialNumber.toLowerCase().includes(kw) ||
      d.model.toLowerCase().includes(kw) ||
      d.brandName.toLowerCase().includes(kw);
  });
  
 return (<div className="space-y-6"><PageHeading title="Thiết bị của tôi" description="Lưu thông tin thiết bị, theo dõi bảo hành và gửi yêu cầu khi cần sửa chữa."><button onClick={openCreateModal} className="btn-primary"><Plus size={17}/>Đăng ký thiết bị</button></PageHeading>
  <div className="device-toolbar"><div className="relative"><label htmlFor="device-search" className="sr-only">Tìm thiết bị</label><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500" size={17}/><input id="device-search" className="input-field pl-10" value={keyword} onChange={e=>setKeyword(e.target.value)} placeholder="Tên thiết bị, serial, hãng hoặc model"/></div><span><strong className="font-mono">{filtered.length}</strong> thiết bị</span></div>
  {loadError?<ErrorState message={loadError} onRetry={loadData}/>:loading?<PageLoading heading={false} label="Đang tải thiết bị…" />:filtered.length===0?<div className="card empty-panel"><Laptop size={32} strokeWidth={1.3}/><h2>{keyword?'Không tìm thấy thiết bị phù hợp':'Chưa có thiết bị nào'}</h2><p>{keyword?'Thử tìm bằng tên, hãng hoặc một phần số serial.':'Đăng ký thiết bị để quản lý bảo hành và gửi yêu cầu sửa chữa.'}</p>{keyword?<button className="btn-secondary" onClick={()=>setKeyword('')}>Xóa tìm kiếm</button>:<button className="btn-primary" onClick={openCreateModal}><Plus size={16}/>Đăng ký thiết bị đầu tiên</button>}</div>:
   <div className="device-grid content-reveal">{filtered.map(dev=><article key={dev.id} className="card device-card"><header><span className="device-symbol"><Laptop size={28} strokeWidth={1.3}/></span><WarrantyBadge underWarranty={dev.underWarranty}/></header><div className="device-name"><h2>{dev.deviceName}</h2><p>{dev.brandName} · {dev.categoryName}</p></div>
    <dl className="device-facts"><div><dt>Model</dt><dd className="code-text">{dev.model}</dd></div><div><dt>Số serial</dt><dd><button className="serial-copy code-text" onClick={()=>copySerial(dev.serialNumber)} aria-label={`Sao chép serial ${dev.serialNumber}`}>{dev.serialNumber}<Copy size={13}/></button></dd></div><div><dt>Ngày mua</dt><dd className="code-text">{formatDate(dev.purchaseDate)}</dd></div><div><dt>Hạn bảo hành</dt><dd className="code-text">{formatDate(dev.warrantyEndDate)}</dd></div></dl>
    {dev.hasRequests && <p className="text-xs text-stone-600">{dev.openRequestCode
      ? `Đang có phiếu ${dev.openRequestCode} chưa kết thúc.`
      : 'Đã có lịch sử sửa chữa.'} Thông tin thiết bị đã khóa.</p>}
    <footer><button disabled={!!dev.openRequestCode} onClick={()=>navigate(`/customer/requests?newDeviceId=${dev.id}`)} className="btn-secondary"><Wrench size={16}/>Gửi sửa chữa</button><div className="flex gap-1"><button className="icon-button" disabled={dev.hasRequests} aria-label={`Chỉnh sửa ${dev.deviceName}`} onClick={()=>openEditModal(dev)}><Pencil size={17}/></button><button className="icon-button" disabled={dev.hasRequests} aria-label={`Xóa ${dev.deviceName}`} onClick={()=>handleDelete(dev)}><Trash2 size={17}/></button></div></footer>
   </article>)}</div>}
      {/* Modal Add/Edit Device */}
      {modalOpen && (
        <Modal label="Thông tin thiết bị" onClose={() => setModalOpen(false)} busy={isSubmitting || reloading}>
          <div className="card w-full max-w-xl p-6 sm:p-8 shadow-floating ">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h2 className="text-lg font-semibold text-stone-900">
                {editing ? 'Cập nhật thiết bị điện tử' : 'Đăng ký thiết bị mới'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Đóng biểu mẫu" disabled={isSubmitting || reloading} className="icon-button"
              >
                <X className="h-5 w-5" aria-label="Đóng" />
              </button>
            </div>

            {modalError && (
              <div ref={conflictAlert} role="alert" tabIndex={refreshRequired ? -1 : undefined}
                className="mt-4 flex items-start gap-3 rounded-2xl border border-stone-200 bg-terracotta-600/5 p-3.5 text-xs font-semibold text-ink-950">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-950" />
                <div>
                  <p>{modalError}</p>
                  {refreshRequired && <p className="mt-1 font-normal">Tải thông tin mới nhất sẽ bỏ các chỉnh sửa chưa lưu.</p>}
                </div>
              </div>
            )}

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="deviceName" className="field-label">Tên thiết bị *</label>
                <input id="deviceName"
                  type="text"
                  placeholder="VD: iPhone 15 Pro Max 256GB, Dell XPS 13 9320..."
                  className="input-field"
                  {...register('deviceName', { required: 'Tên thiết bị không được để trống', maxLength: {value:150,message:'Tên thiết bị tối đa 150 ký tự'},validate:v=>v.trim().length>0||'Tên thiết bị không được để trống' })}
                />
                {errors.deviceName && <p className="mt-1 text-xs text-ink-950">{errors.deviceName.message}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="brandId" className="field-label">Thương hiệu *</label>
                  <select id="brandId" className="input-field" {...register('brandId', { required: 'Vui lòng chọn hãng' })}>
                    <option value="">-- Chọn hãng --</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  {errors.brandId&&<p className="field-error">{errors.brandId.message}</p>}
                </div>

                <div>
                  <label htmlFor="categoryId" className="field-label">Loại thiết bị *</label>
                  <select id="categoryId"
                    className="input-field"
                    {...register('categoryId', { required: 'Vui lòng chọn loại thiết bị' })}
                  >
                    <option value="">-- Chọn loại --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.defaultWarrantyMonths} tháng BH)
                      </option>
                    ))}
                  </select>
                  {errors.categoryId&&<p className="field-error">{errors.categoryId.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="model" className="field-label">Mã Model *</label>
                  <input id="model"
                    type="text"
                    placeholder="VD: A3106, XPS-9320"
                    className="input-field font-mono"
                    {...register('model', { required: 'Model không được để trống', maxLength: {value:100,message:'Model tối đa 100 ký tự'},validate:v=>v.trim().length>0||'Model không được để trống' })}
                  />
                  {errors.model && <p className="mt-1 text-xs text-ink-950">{errors.model.message}</p>}
                </div>

                <div>
                  <label htmlFor="serialNumber" className="field-label">Số serial *</label>
                  <input id="serialNumber"
                    type="text"
                    placeholder="VD: SN-APPLE-2026-99"
                    className="input-field font-mono uppercase font-bold"
                    {...register('serialNumber', { required: 'Số Serial không được để trống', maxLength: {value:100,message:'Số Serial tối đa 100 ký tự'},validate:v=>v.trim().length>0||'Số Serial không được để trống' })}
                  />
                  {errors.serialNumber && (
                    <p className="mt-1 text-xs text-ink-950">{errors.serialNumber.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="purchaseDate" className="field-label">Ngày mua thiết bị *</label>
                  <input id="purchaseDate" max={businessDateISO()}
                    type="date"
                    className="input-field font-mono"
                    aria-invalid={!!errors.purchaseDate} {...register('purchaseDate', { required: 'Vui lòng chọn ngày mua', validate: v=>v<=businessDateISO() || 'Ngày mua không được ở tương lai.' })}
                  />
                  {errors.purchaseDate&&<p className="field-error">{errors.purchaseDate.message}</p>}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="warrantyEndDate" className="field-label mb-0">Hạn bảo hành *</label>
                    <button
                      type="button"
                      onClick={suggestWarrantyDate}
                      className="text-[11px] font-bold text-ink-950 hover:underline"
                    >
                      Gợi ý ngày
                    </button>
                  </div>
                  <input id="warrantyEndDate"
                    type="date"
                    className="input-field font-mono"
                    aria-invalid={!!errors.warrantyEndDate}
                    {...register('warrantyEndDate', {
                      required: 'Vui lòng chọn ngày hết hạn',
                      validate: value => value >= watchPurchaseDate || 'Ngày hết hạn bảo hành không được trước ngày mua.',
                      onChange: () => setUseSuggestedWarranty(false),
                    })}
                  />
                  {errors.warrantyEndDate&&<p className="field-error">{errors.warrantyEndDate.message}</p>}
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-stone-100 pt-5">
                <button type="button" disabled={isSubmitting || reloading} onClick={() => setModalOpen(false)} className="btn-secondary">
                  Hủy bỏ
                </button>
                {refreshRequired ? (
                  <button type="button" disabled={reloading} aria-busy={reloading} onClick={reloadEditedDevice} className="btn-primary">
                    {reloading ? 'Đang tải…' : 'Tải thông tin mới nhất'}
                  </button>
                ) : (
                  <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="btn-primary">
                    {isSubmitting ? 'Đang lưu...' : editing ? 'Lưu cập nhật' : 'Đăng ký thiết bị'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
