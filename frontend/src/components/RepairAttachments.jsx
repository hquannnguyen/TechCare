import { useEffect, useState } from 'react';
import { Paperclip, Play, X, Download } from 'lucide-react';
import { attachmentApi } from '../api/attachments';
import { extractErrorMessage } from '../api/axiosClient';
import { useObjectUrl } from './AttachmentPicker';
import Modal from './Modal';
import { Bone } from './Skeleton';

function Media({ requestId, file }) {
  const video = file.contentType.startsWith('video/');
  const [load, setLoad] = useState(!video);
  const [blob, setBlob] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const url = useObjectUrl(blob);
  useEffect(() => {
    if (!load) return;
    const abort = new AbortController();
    setError('');
    setMediaError(false);
    attachmentApi.content(requestId, file.id, abort.signal).then(res => { if (!abort.signal.aborted) setBlob(res.data); })
      .catch(err => { if (!abort.signal.aborted) setError(extractErrorMessage(err)); });
    return () => abort.abort();
  }, [load, attempt, requestId, file.id]);
  return <article className="min-w-0 overflow-hidden rounded-xl border border-stone-200 bg-canvas">
    <div className="flex aspect-video items-center justify-center overflow-hidden bg-parchment">
      {error ? <div role="alert" className="p-3 text-center text-xs"><p>{error}</p><button className="btn-secondary mt-2" onClick={() => setAttempt(n => n + 1)}>Tải lại</button></div>
        : mediaError ? <div role="alert" className="p-4 text-center text-xs leading-relaxed"><p>Không thể xem trước tệp này. Tệp có thể bị lỗi hoặc trình duyệt chưa hỗ trợ định dạng. Bạn có thể tải xuống để kiểm tra.</p><button type="button" className="btn-secondary mt-2" onClick={() => setAttempt(n => n + 1)}>Tải lại</button></div>
        : url ? video ? <video src={url} controls playsInline preload="metadata" onError={() => setMediaError(true)} className="h-full w-full object-contain" aria-label={file.originalName} />
          : <button className="h-full w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta-600" onClick={() => setExpanded(true)} aria-label={`Phóng to ${file.originalName}`}><img src={url} alt={file.originalName} onError={() => setMediaError(true)} className="h-full w-full object-contain" /></button>
        : load ? <div role="status" className="skeleton-scene h-full w-full"><span className="sr-only">Đang tải {video ? 'video' : 'ảnh'}…</span><Bone className="h-full w-full rounded-none" /></div>
          : <button className="btn-secondary" onClick={() => setLoad(true)}><Play size={16} aria-hidden="true" />Xem video</button>}
    </div>
    <div className="p-3"><p className="break-words text-xs font-semibold">{file.originalName}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-xs text-stone-500">{(file.sizeBytes / (1024 * 1024)).toFixed(2)} MB</span>
      {url && <a href={url} download={file.originalName} className="text-link inline-flex min-h-11 items-center gap-1 text-xs"><Download size={14} aria-hidden="true" />Tải xuống</a>}</div></div>
    {expanded && <Modal label={`Xem ảnh ${file.originalName}`} onClose={() => setExpanded(false)}><div className="card w-full max-w-4xl p-4"><header className="mb-3 flex items-center justify-between gap-3"><p className="min-w-0 break-words text-sm font-semibold">{file.originalName}</p><button className="icon-button shrink-0" aria-label="Đóng ảnh" onClick={() => setExpanded(false)}><X size={20} /></button></header><img src={url} alt={file.originalName} className="max-h-[70dvh] w-full object-contain" /></div></Modal>}
  </article>;
}

export default function RepairAttachments({ requestId }) {
  const [files, setFiles] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setFiles(null); setError('');
    attachmentApi.list(requestId, abort.signal).then(res => { if (!abort.signal.aborted) setFiles(res.data); })
      .catch(err => { if (!abort.signal.aborted) setError(extractErrorMessage(err)); });
    return () => abort.abort();
  }, [requestId, attempt]);
  return <section className="card p-5 sm:p-6"><h2 className="section-title mb-2 flex items-center gap-2"><Paperclip size={18} aria-hidden="true" />Ảnh & video đính kèm{files?.length > 0 && <span className="count-label">{files.length}</span>}</h2>
    <p className="mb-4 text-xs leading-relaxed text-stone-500">Hình ảnh, video khách hàng cung cấp để hỗ trợ kiểm tra lỗi.</p>
    {error ? <div role="alert" className="text-sm"><p>{error}</p><button className="btn-secondary mt-3" onClick={() => setAttempt(n => n + 1)}>Thử lại</button></div>
      : files === null ? <div role="status" className="skeleton-scene grid grid-cols-1 gap-4 sm:grid-cols-2"><span className="sr-only">Đang tải tệp đính kèm…</span>{[0, 1].map(i => <div key={i} className="space-y-3" style={{ '--i': i }}><Bone className="aspect-video h-auto w-full rounded-xl" /><Bone className="w-2/3" /></div>)}</div>
        : files.length === 0 ? <p className="rounded-xl bg-canvas p-4 text-sm text-stone-500">Phiếu này chưa có ảnh hoặc video đính kèm.</p>
          : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{files.map(file => <Media key={file.id} requestId={requestId} file={file} />)}</div>}
  </section>;
}
