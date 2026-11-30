import { Clock3, MessageSquare, Wrench, CircleCheck, PackageCheck, CircleX, ShieldCheck, ShieldAlert, AlertTriangle } from 'lucide-react';
import { STATUS_META, SEVERITY_META } from '../utils/format';
const icons={PENDING:Clock3,QUOTED:MessageSquare,IN_PROGRESS:Wrench,COMPLETED:CircleCheck,DELIVERED:PackageCheck,CANCELLED:CircleX};
export function StatusBadge({status,size='default'}) {
 const Icon=icons[status]||Clock3;
 return <span className={`status-badge ${['QUOTED','IN_PROGRESS'].includes(status)?'status-active':''} ${size==='sm'?'status-small':''}`}><Icon size={13} aria-hidden="true"/>{STATUS_META[status]?.label||status}</span>;
}
export function SeverityBadge({severity}) {
 return <span className={`severity-badge ${severity==='CRITICAL'?'text-ink-950':'text-stone-600'}`}>{severity==='CRITICAL'&&<AlertTriangle size={13}/>}Mức độ: {SEVERITY_META[severity]?.label||severity}</span>;
}
export function WarrantyBadge({status,underWarranty}) {
 const valid=status?status==='IN_WARRANTY':underWarranty;
 const Icon=valid?ShieldCheck:ShieldAlert;
 return <span className="warranty-badge"><Icon size={14}/>{status?(valid?'Áp dụng bảo hành':'Không áp dụng bảo hành'):(valid?'Còn hạn bảo hành':'Hết hạn bảo hành')}</span>;
}
