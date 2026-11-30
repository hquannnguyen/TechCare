import { useEffect, useState } from 'react';
import { useController } from 'react-hook-form';
import { Paperclip, X, Film } from 'lucide-react';

const MB = 1024 * 1024;
export const attachmentAccept = '.jpg,.jpeg,.png,.webp,.mp4,.webm';
export function validateAttachments(files = []) {
  if (files.length > 5) return 'Mỗi phiếu được đính kèm tối đa 5 tệp.';
  if (files.reduce((sum, f) => sum + f.size, 0) > 50 * MB) return 'Tổng dung lượng tệp không được vượt quá 50 MB.';
  for (const file of files) {
    if (!/\.(jpe?g|png|webp|mp4|webm)$/i.test(file.name)) return 'Chỉ chọn ảnh JPG, PNG, WebP hoặc video MP4, WebM.';
    if (!file.size) return 'Tệp đính kèm không được để trống.';
    const video = /\.(mp4|webm)$/i.test(file.name);
    if (file.size > (video ? 20 : 5) * MB) return `${file.name}: ${video ? 'video tối đa 20 MB' : 'ảnh tối đa 5 MB'}.`;
  }
  return true;
}

export function useObjectUrl(blob) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!blob) { setUrl(''); return; }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

function Preview({ file, onRemove, disabled }) {
  const url = useObjectUrl(file);
  const video = /\.(mp4|webm)$/i.test(file.name);
  return <li className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-2">
    {video ? <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-lg bg-parchment"><Film size={20} aria-hidden="true" /></div>
      : <img src={url || undefined} alt={`Ảnh đã chọn: ${file.name}`} className="h-14 w-16 shrink-0 rounded-lg object-cover" />}
    <div className="min-w-0 flex-1"><p className="break-words text-xs font-semibold">{file.name}</p><p className="mt-1 font-mono text-xs text-stone-500">{(file.size / MB).toFixed(2)} MB · {video ? 'Video' : 'Ảnh'}</p></div>
    <button type="button" className="icon-button shrink-0" disabled={disabled} onClick={onRemove} aria-label={`Bỏ tệp ${file.name}`}><X size={17} /></button>
    {video && url && <video src={url} controls playsInline preload="metadata" aria-label={`Xem trước ${file.name}`} className="aspect-video w-full rounded-lg bg-parchment object-contain" />}
  </li>;
}

export default function AttachmentPicker({ control, trigger, disabled }) {
  const { field, fieldState } = useController({ name: 'attachments', control, defaultValue: [], rules: { validate: validateAttachments } });
  const files = field.value || [];
  const change = next => { field.onChange(next); void trigger('attachments'); };
  return <fieldset disabled={disabled} className="min-w-0 space-y-3">
    <legend className="field-label">Ảnh / video tình trạng lỗi <span className="font-normal text-stone-500">(không bắt buộc)</span></legend>
    <p id="attachment-hint" className="text-xs leading-relaxed text-stone-600">Chụp rõ vị trí hỏng hoặc quay lại lúc lỗi xảy ra. Tối đa 5 tệp: JPG, PNG, WebP ≤ 5 MB; MP4, WebM ≤ 20 MB. Tổng ≤ 50 MB.</p>
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-stone-300 bg-canvas p-3 transition-colors hover:border-terracotta-600 focus-within:ring-2 focus-within:ring-terracotta-600 motion-reduce:transition-none">
      <Paperclip size={19} className="shrink-0 text-terracotta-600" aria-hidden="true" />
      <span className="sr-only">Chọn ảnh hoặc video</span>
      <input ref={field.ref} type="file" multiple accept={attachmentAccept} aria-label="Chọn ảnh hoặc video"
        aria-describedby={`attachment-hint${fieldState.error ? ' attachment-error' : ''}`} aria-invalid={!!fieldState.error}
        className="min-w-0 w-full text-xs text-stone-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-parchment file:px-3 file:py-3 file:font-semibold file:text-ink-950"
        onBlur={field.onBlur} onChange={e => { change([...files, ...Array.from(e.target.files || [])]); e.target.value = ''; }} />
    </label>
    {fieldState.error && <p id="attachment-error" role="alert" className="text-xs font-semibold text-terracotta-600">{fieldState.error.message}</p>}
    {files.length > 0 && <><p className="text-xs text-stone-600" aria-live="polite">Đã chọn {files.length}/5 tệp · {(files.reduce((sum, f) => sum + f.size, 0) / MB).toFixed(2)} MB</p>
      <ul className="space-y-2">{files.map((file, i) => <Preview key={`${file.name}-${file.lastModified}-${i}`} file={file} disabled={disabled} onRemove={() => change(files.filter((_, index) => index !== i))} />)}</ul></>}
  </fieldset>;
}
