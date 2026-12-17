import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { repairApi } from '../api/endpoints';
import { extractErrorMessage, shouldRefreshRepairDetail } from '../api/axiosClient';
import { formatVND } from '../utils/format';
import { useToast } from '../context/ToastContext';
import { useConfirm } from './ConfirmProvider';

const blank = { name: '', quantity: '1', unitPrice: '' };

export default function RepairCosts({ req, onChange, onDecision, busy, setBusy, onDirty, reload }) {
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const confirm = useConfirm();
  const toast = useToast();
  const [deciding, setDeciding] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm({ defaultValues: blank });
  const { costs, id } = req;
  const dirty = !!editing || isDirty;
  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
  if (!costs) return null;
  const editable = onChange && req.status === 'IN_PROGRESS';

  const pending = costs.approval === 'PENDING_APPROVAL';
  const rejected = costs.approval === 'REJECTED';
  const bundle = costs.laborCost == null;
  const freeWarranty = req.warrantyStatus === 'IN_WARRANTY' && req.estimatedCost === 0;
  const summary = [
    [bundle ? 'Báo giá trọn gói' : 'Tiền công', costs.laborCost ?? req.estimatedCost],
    ['Tiền linh kiện', costs.partsTotal],
    ['Tổng chi phí sửa chữa', costs.totalCost],
    ...(freeWarranty ? [['Bảo hành chi trả', costs.warrantyCovered]] : []),
    ...(costs.additionalCost > 0 ? [['Phát sinh so với báo giá', costs.additionalCost]] : []),
    ...(pending || rejected || freeWarranty || costs.additionalCost > 0
      ? [[pending || rejected ? 'Tổng đề xuất' : 'Khách phải trả', costs.customerTotal]] : []),
  ];

  async function decide(accept) {
    const action = accept ? 'Đồng ý' : 'Từ chối';
    if (!await confirm(`${req.requestCode} · ${action} phát sinh ${formatVND(costs.additionalCost)}?\nTổng đề xuất ${formatVND(costs.customerTotal)}.`)) return;
    setDeciding(true);
    try {
      const { data } = await repairApi.respondExtraCost(id, accept, costs.version);
      onDecision(data);
      toast.success(accept ? 'Đã duyệt chi phí phát sinh.' : 'Đã từ chối chi phí phát sinh.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
      if (shouldRefreshRepairDetail(err)) await reload();
    } finally {
      setDeciding(false);
    }
  }

  function select(part) {
    setEditing(part);
    reset(part || blank);
    setError('');
  }

  async function save(operation) {
    setBusy(true);
    setError('');
    try {
      const { data } = await operation();
      onChange(current => ({ ...current, costs: data }));
      select(null);
      toast.success('Đã cập nhật chi phí sửa chữa.');
      // Refresh the audit trail without unmounting the status form or losing its note.
      try {
        const detail = await repairApi.getDetail(id);
        onChange(detail.data);
      } catch {
        toast.error('Đã lưu chi phí. Hãy tải lại trang để xem nhật ký mới nhất.');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
      if (shouldRefreshRepairDetail(err) || err.response?.status === 404) {
        toast.error(extractErrorMessage(err));
        await reload();
      }
    } finally {
      setBusy(false);
    }
  }

  function submit({ name, quantity, unitPrice }) {
    return save(() => editing
      ? repairApi.changePartQuantity(id, editing.id, Number(quantity), costs.version)
      : repairApi.addPart(id, { name: name.trim(), quantity: Number(quantity), unitPrice: Number(unitPrice) }, costs.version));
  }

  async function remove(part) {
    if (await confirm('Xóa ' + part.name + ' khỏi phiếu ' + req.requestCode + '?')) {
      await save(() => repairApi.removePart(id, part.id, costs.version));
    }
  }

  return <section className="card p-5 sm:p-6 space-y-4">
    <h2 className="section-title">Linh kiện thay thế</h2>
    {bundle && !freeWarranty && <p className="text-sm text-stone-600">Báo giá cũ đã gồm linh kiện. Chỉ phần vượt giá trọn gói mới phát sinh thêm.</p>}
    {freeWarranty && <p className="text-sm font-medium">Bảo hành miễn phí toàn bộ. Khách không phải trả tiền linh kiện.</p>}
    {costs.parts.length === 0 && <p className="text-sm text-stone-600">Chưa ghi nhận linh kiện.</p>}
    {costs.parts.map(part => <div key={part.id} className="flex flex-wrap justify-between gap-3 border-b border-stone-200 pb-3 text-sm">
      <div className="min-w-0">
        <strong className="break-words">{part.name}</strong>
        <p className="font-mono tabular-nums text-xs text-stone-600 mt-1">{part.quantity} × {formatVND(part.unitPrice)}</p>
      </div>
      <div className="text-right">
        <strong className="font-mono tabular-nums">{formatVND(part.subtotal)}</strong>
        {editable && <div className="flex gap-4 mt-2 text-xs">
          <button type="button" disabled={busy || dirty} className="text-link disabled:opacity-40" onClick={() => select(part)}>Sửa số lượng</button>
          <button type="button" disabled={busy || dirty} className="text-link disabled:opacity-40" onClick={() => remove(part)}>Xóa</button>
        </div>}
      </div>
    </div>)}
    {editable && <form onSubmit={handleSubmit(submit)} noValidate>
      <fieldset disabled={busy} className="grid grid-cols-2 gap-3 min-w-0">
        <label className="col-span-2 field-label">Tên linh kiện
          <input className="input-field mt-1" maxLength={150} readOnly={!!editing}
            {...register('name', { validate: v => !!v.trim() || 'Vui lòng nhập tên linh kiện.' })} />
        </label>
        <label className="field-label">Số lượng
          <input className="input-field mt-1" type="number" min="1" max="9999"
            {...register('quantity', { validate: v => (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 9999) || 'Số lượng phải là số nguyên từ 1 đến 9999.' })} />
        </label>
        <label className="field-label">Đơn giá (VNĐ)
          <input className="input-field mt-1" type="number" min="0" readOnly={!!editing}
            {...register('unitPrice', { validate: v => (/^\d+$/.test(v) && Number(v) < 1e10) || 'Đơn giá phải là số nguyên không âm, tối đa 10 chữ số.' })} />
        </label>
        {Object.entries(errors).map(([key, e]) => <p key={key} role="alert" className="col-span-2 field-error">{e.message}</p>)}
        {error && <p role="alert" className="col-span-2 field-error">{error}</p>}
        <div className="col-span-2 flex flex-wrap gap-2">
          <button className="btn-primary" type="submit">{editing ? 'Lưu số lượng' : 'Thêm linh kiện'}</button>
          {dirty && <button className="btn-secondary" type="button" onClick={() => select(null)}>Hủy</button>}
        </div>
      </fieldset>
    </form>}
    <dl aria-live="polite" className="rounded-xl bg-parchment p-4 space-y-2 text-sm">
      {summary.map(([label, amount]) =>
        <div key={label} className="flex flex-wrap justify-between gap-2 last:border-t last:border-stone-200 last:pt-3 last:font-bold">
          <dt>{label}</dt><dd className="font-mono tabular-nums">{formatVND(amount)}</dd>
        </div>)}
    </dl>
    {costs.additionalCost > 0 && <div className="space-y-3 border-t border-stone-200 pt-4 text-sm">
      <h3 className="font-semibold">{pending ? 'Chờ khách duyệt phát sinh' : rejected ? 'Khách đã từ chối phát sinh' : 'Khách đã duyệt phát sinh'}</h3>
      {(pending || rejected) && <p>Khách đã duyệt báo giá ban đầu {formatVND(req.estimatedCost)}. {rejected
        ? 'Kỹ thuật viên cần điều chỉnh bảng linh kiện trước khi hoàn tất.'
        : 'Mỗi lần thay đổi linh kiện sẽ thay thế đề xuất hiện tại.'}</p>}
      {onDecision && pending && req.status === 'IN_PROGRESS' && <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={deciding} onClick={() => decide(true)}>Duyệt phát sinh</button>
        <button type="button" className="btn-secondary" disabled={deciding} onClick={() => decide(false)}>Từ chối phát sinh</button>
      </div>}
      {editable && (pending || rejected) && <button type="button" className="btn-secondary" onClick={reload} disabled={busy || dirty}>Kiểm tra phản hồi</button>}
    </div>}
  </section>;
}
