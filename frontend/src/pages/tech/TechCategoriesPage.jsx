import { ErrorState } from '../../components/Feedback';
import { ListSkeleton } from '../../components/Skeleton';
import Modal from '../../components/Modal';
import { useConfirm } from '../../components/ConfirmProvider';
import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Pencil, Trash2, Tag, Layers, X, AlertCircle, Sparkles } from 'lucide-react';
import { brandApi, categoryApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';

export default function TechCategoriesPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const [tab, setTab] = useState('categories'); // 'categories' | 'brands'
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [modalError, setModalError] = useState('');
  const [catalogChanged, setCatalogChanged] = useState(false);
  const [reloading, setReloading] = useState(false);
  const conflictAlert = useRef(null);

  useEffect(() => {
    if (catalogChanged && modalError) conflictAlert.current?.focus();
  }, [catalogChanged, modalError]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const loadAll = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [bRes, cRes] = await Promise.all([brandApi.getAll(), categoryApi.getAll()]);
      setBrands(bRes.data);
      setCategories(cRes.data);
    } catch (err) {
      setLoadError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openModal = (item = null) => {
    setEditing(item);
    setModalError('');
    setCatalogChanged(false);
    if (tab === 'brands') {
      reset({ name: item?.name || '', description: item?.description || '' });
    } else {
      reset({
        name: item?.name || '',
        description: item?.description || '',
        defaultWarrantyMonths: item?.defaultWarrantyMonths ?? 12,
        warrantyPolicyNote: item?.warrantyPolicyNote || '',
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (form) => {
    if (catalogChanged) return;
    setModalError('');
    try {
      if (tab === 'brands') {
        const payload = { name: form.name, description: form.description };
        if (editing) {
          await brandApi.update(editing.id, { ...payload, expectedVersion: editing.version });
          toast.success('Đã cập nhật hãng sản xuất.');
        } else {
          await brandApi.create(payload);
          toast.success('Đã thêm hãng sản xuất mới.');
        }
      } else {
        const payload = {
          name: form.name,
          description: form.description,
          defaultWarrantyMonths: Number(form.defaultWarrantyMonths),
          warrantyPolicyNote: form.warrantyPolicyNote,
        };
        if (editing) {
          await categoryApi.update(editing.id, { ...payload, expectedVersion: editing.version });
          toast.success('Đã cập nhật loại thiết bị.');
        } else {
          await categoryApi.create(payload);
          toast.success('Đã thêm loại thiết bị mới.');
        }
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      setModalError(extractErrorMessage(err));
      const code = err.response?.data?.error;
      setCatalogChanged(!!editing && ['CATALOG_CHANGED', 'CONCURRENT_UPDATE', 'NOT_FOUND'].includes(code));
    }
  };

  const reloadCatalogItem = async () => {
    setReloading(true);
    try {
      const isBrand = tab === 'brands';
      const { data } = await (isBrand ? brandApi : categoryApi).getAll();
      if (isBrand) setBrands(data);
      else setCategories(data);
      const latestItem = data.find(item => item.id === editing.id);
      if (latestItem) openModal(latestItem);
      else {
        setModalOpen(false);
        toast.error('Mục danh mục này đã bị xóa.');
      }
    } catch (err) {
      setModalError(extractErrorMessage(err));
    } finally {
      setReloading(false);
    }
  };

  const handleDelete = async (item) => {
    if (!await confirm(`Xác nhận xóa "${item.name}"? Thao tác này sẽ thất bại nếu đang có thiết bị liên kết.`))
      return;
    try {
      if (tab === 'brands') {
        await brandApi.remove(item.id);
        toast.success('Đã xóa hãng sản xuất.');
      } else {
        await categoryApi.remove(item.id);
        toast.success('Đã xóa loại thiết bị.');
      }
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1 className="font-display">
            Danh mục thiết bị
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-500">
            Quản lý hãng sản xuất, loại thiết bị và thông tin bảo hành tham khảo.
          </p>
        </div>

        <button onClick={() => openModal()} className="btn-primary">
          <Plus className="h-4 w-4" />
          {tab === 'categories' ? 'Thêm loại thiết bị' : 'Thêm hãng sản xuất'}
        </button>
      </div>

      {/* Tabs */}
      <div className="catalog-tabs">
        <button
          aria-pressed={tab === 'categories'} onClick={() => setTab('categories')}
          className={`catalog-tab ${
            tab === 'categories'
              ? 'is-selected'
              : ''
          }`}
        >
          <Layers className="h-4 w-4" />
          Loại thiết bị ({categories.length})
        </button>
        <button
          aria-pressed={tab === 'brands'} onClick={() => setTab('brands')}
          className={`catalog-tab ${
            tab === 'brands'
              ? 'is-selected'
              : ''
          }`}
        >
          <Tag className="h-4 w-4" />
          Hãng sản xuất ({brands.length})
        </button>
      </div>


      {loadError?<ErrorState message={loadError} onRetry={loadAll}/>:loading?<ListSkeleton/>:
       <section className="card catalog-list">{(tab==='categories'?categories:brands).length===0?<p className="p-8 text-stone-500">Chưa có danh mục. Thêm mục đầu tiên để bắt đầu.</p>:(tab==='categories'?categories:brands).map(item=><article key={item.id} className="catalog-row">
        <span className="catalog-icon" aria-hidden="true">{tab==='categories'?<Layers size={23} strokeWidth={1.5}/>:<Tag size={23} strokeWidth={1.5}/>}</span>
        <div className="catalog-copy"><h2>{item.name}</h2><p>{item.description||'Chưa có mô tả'}</p>{item.warrantyPolicyNote&&<p className="catalog-policy"><span>Chính sách:</span> {item.warrantyPolicyNote}</p>}</div>
        {tab==='categories'&&<div className="catalog-warranty"><strong>{item.defaultWarrantyMonths}</strong><span>tháng bảo hành tham khảo</span></div>}
        <div className="catalog-actions"><button className="icon-button" aria-label={`Chỉnh sửa ${item.name}`} onClick={()=>openModal(item)}><Pencil size={17}/></button><button className="icon-button" aria-label={`Xóa ${item.name}`} onClick={()=>handleDelete(item)}><Trash2 size={17}/></button></div>
       </article>)}</section>}
      {/* Modal Add/Edit */}
      {modalOpen && (
        <Modal label="Danh mục thiết bị" onClose={() => setModalOpen(false)} busy={isSubmitting || reloading}>
          <div className="card w-full max-w-lg p-6 shadow-floating ">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h2 className="text-lg font-bold text-stone-900">
                {editing
                  ? `Chỉnh sửa ${tab === 'brands' ? 'hãng sản xuất' : 'loại thiết bị'}`
                  : `Thêm ${tab === 'brands' ? 'hãng sản xuất' : 'loại thiết bị'} mới`}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Đóng biểu mẫu" disabled={isSubmitting || reloading} className="icon-button"
              >
                <X className="h-5 w-5" aria-label="Đóng" />
              </button>
            </div>

            {modalError && (
              <div ref={conflictAlert} role="alert" tabIndex={catalogChanged ? -1 : undefined} className="mt-4 flex items-start gap-2.5 rounded-xl border border-stone-200 bg-terracotta-600/5 p-3 text-xs text-ink-950">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-950" />
                <div>
                  <p>{modalError}</p>
                  {catalogChanged && <p className="mt-1">Tải dữ liệu mới nhất sẽ bỏ các chỉnh sửa chưa lưu.</p>}
                </div>
              </div>
            )}

            <form noValidate onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              <div>
                <label htmlFor="name" className="field-label">Tên {tab === 'brands' ? 'hãng' : 'loại thiết bị'} *</label>
                <input id="name"
                  type="text"
                  placeholder={tab === 'brands' ? 'VD: Apple, Samsung, Dell...' : 'VD: Điện thoại, Laptop...'}
                  className="input-field"
                  aria-invalid={!!errors.name}
                  {...register('name', { required: 'Tên không được để trống', maxLength: {value:100,message:'Tối đa 100 ký tự'}, validate: v => v.trim().length > 0 || 'Tên không được để trống' })}
                />
                {errors.name && <p className="field-error">{errors.name.message}</p>}
              </div>

              {tab === 'categories' && (
                <div>
                  <label htmlFor="defaultWarrantyMonths" className="field-label">Thời hạn bảo hành mặc định (Tháng) *</label>
                  <input id="defaultWarrantyMonths"
                    type="number"
                    min="0"
                    placeholder="12"
                    className="input-field font-mono"
                    aria-invalid={!!errors.defaultWarrantyMonths}
                    {...register('defaultWarrantyMonths', {
                      required: 'Vui lòng nhập số tháng',
                      min: { value: 0, message: 'Số tháng không âm' },
                      max: { value: 120, message: 'Thời hạn tối đa 120 tháng' },
                      validate: value => Number.isInteger(Number(value)) || 'Số tháng phải là số nguyên',
                    })}
                  />
                  {errors.defaultWarrantyMonths && (
                    <p className="field-error">{errors.defaultWarrantyMonths.message}</p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="description" className="field-label">Mô tả</label>
                <textarea id="description"
                  rows={2}
                  placeholder="Ghi chú chi tiết về dòng thiết bị..."
                  className="input-field"
                  aria-invalid={!!errors.description}
                  {...register('description', { maxLength: { value: 2000, message: 'Mô tả tối đa 2000 ký tự' } })}
                />
                {errors.description && <p className="field-error">{errors.description.message}</p>}
              </div>

              {tab === 'categories' && (
                <div>
                  <label htmlFor="warrantyPolicyNote" className="field-label">Chính sách bảo hành tham chiếu</label>
                  <textarea id="warrantyPolicyNote"
                    rows={2}
                    placeholder="VD: Bảo hành 12 tháng thân máy; không bảo hành rơi vỡ..."
                    className="input-field"
                    aria-invalid={!!errors.warrantyPolicyNote}
                    {...register('warrantyPolicyNote', { maxLength: { value: 2000, message: 'Chính sách bảo hành tối đa 2000 ký tự' } })}
                  />
                  {errors.warrantyPolicyNote && <p className="field-error">{errors.warrantyPolicyNote.message}</p>}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-stone-100 pt-4">
                <button type="button" disabled={isSubmitting || reloading} onClick={() => setModalOpen(false)} className="btn-secondary">
                  Hủy
                </button>
                {catalogChanged ? (
                  <button type="button" disabled={reloading} aria-busy={reloading} onClick={reloadCatalogItem} className="btn-primary">
                    {reloading ? 'Đang tải…' : 'Tải dữ liệu mới nhất'}
                  </button>
                ) : (
                  <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="btn-primary">
                    {isSubmitting ? 'Đang lưu...' : 'Lưu thông tin'}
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
