import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { StatusBadge, SeverityBadge } from './StatusBadge';
import { formatDateTime, formatVND } from '../utils/format';

/** One semantic table, with labelled stacked rows on smaller screens. */
export default function RequestList({ requests, technician = false }) {
 return <table className="data-table request-table"><thead><tr>
  <th>Phiếu / Ngày gửi</th>{technician&&<th>Khách hàng</th>}<th>Thiết bị</th><th>Trạng thái</th><th>Chi phí</th><th><span className="sr-only">Thao tác</span></th>
 </tr></thead><tbody>{requests.map(r=><tr key={r.id}>
  <td data-label="Phiếu"><Link className="code-text text-link" to={`/${technician?'tech':'customer'}/requests/${r.id}`}>{r.requestCode}</Link><div className="code-text text-stone-500 mt-1.5">{formatDateTime(r.createdAt)}</div></td>
  {technician&&<td data-label="Khách hàng"><strong className="font-medium">{r.customerName}</strong><div className="code-text text-stone-500 mt-1">{r.customerPhone}</div></td>}
  <td data-label="Thiết bị"><strong className="font-medium">{r.device?.deviceName}</strong><div className="text-xs text-stone-500 mt-1">{r.device?.categoryName}</div><div className="code-text text-stone-500 mt-1">{r.device?.serialNumber}</div></td>
  <td data-label="Trạng thái"><StatusBadge status={r.status}/><div className="mt-2"><SeverityBadge severity={r.severity}/></div></td>
  <td data-label="Chi phí">
    <strong className="code-text whitespace-nowrap">{formatVND(r.costs?.customerTotal ?? r.estimatedCost)}</strong>
    <div className="text-xs text-stone-600 mt-1">{!r.costs
      ? (r.estimatedCost == null ? 'Chưa báo giá' : 'Báo giá ban đầu')
      : r.costs.approval === 'PENDING_APPROVAL' ? 'Chờ duyệt phát sinh'
      : r.costs.approval === 'REJECTED' ? 'Đã từ chối phát sinh'
      : r.costs.warrantyCovered > 0 ? 'Bảo hành chi trả'
      : r.status === 'IN_PROGRESS' ? 'Khách trả dự kiến' : 'Khách phải trả'}</div>
  </td>
  <td><Link className="btn-secondary request-open" to={`/${technician?'tech':'customer'}/requests/${r.id}`} aria-label={`Mở phiếu ${r.requestCode}`}>Mở phiếu <ArrowUpRight size={15}/></Link></td>
 </tr>)}</tbody></table>;
}
