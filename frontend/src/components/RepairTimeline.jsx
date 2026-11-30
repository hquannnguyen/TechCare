import { formatDateTime, STATUS_META } from '../utils/format';
export default function RepairTimeline({logs=[]}) {
 if(!logs.length)return <p className="text-sm text-stone-500">Chưa có lịch sử được ghi nhận.</p>;
 return <ol className="repair-timeline">{logs.map((log,i)=><li key={log.id} className={i===logs.length-1?'is-latest':''}>
  <span className="timeline-dot" aria-hidden="true"/><h3>{STATUS_META[log.status]?.label||log.status}</h3>
  <time className="code-text text-stone-500" dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time>
  {log.note&&<p className="timeline-note">{log.note}</p>}
  <p className="timeline-author">{log.updatedByName} · {log.updatedByRole==='TECHNICIAN'?'Kỹ thuật viên':'Khách hàng'}</p>
 </li>)}</ol>;
}
