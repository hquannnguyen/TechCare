import { ClipboardCheck, MessageSquareText, PackageCheck, Wrench } from 'lucide-react';
import BrandLogo from './BrandLogo';
const steps = [
  { icon:ClipboardCheck, title:'Gửi yêu cầu', text:'Chọn thiết bị và mô tả tình trạng cần kiểm tra.' },
  { icon:MessageSquareText, title:'Quyết định báo giá', text:'Xem chẩn đoán và chi phí trước khi đồng ý sửa chữa.' },
  { icon:Wrench, title:'Theo dõi xử lý', text:'Mỗi thay đổi đều có thời điểm và ghi chú.' },
  { icon:PackageCheck, title:'Nhận lại thiết bị', text:'Lưu lại lịch sử sửa chữa sau khi bàn giao.' },
];
export default function AuthLayout({ children, register = false, login = false }) {
  return <div className={`auth-layout ${register ? 'auth-layout-register' : ''} ${login ? 'auth-layout-login' : ''}`}>
    <aside className="auth-aside"><BrandLogo />
      <div className="auth-intro"><h2>Chăm sóc thiết bị.<br />Rõ ràng từng bước.</h2>
        <p>Từ lần kiểm tra đầu tiên đến khi nhận lại máy, mọi thông tin sửa chữa đều ở cùng một nơi.</p>
        <ol className="auth-process">{steps.map(({icon:Icon,title,text},i)=><li key={title}>
          <span className="process-icon"><Icon size={20} strokeWidth={1.6}/></span>
          <div><h3>{title}</h3><p>{text}</p></div><span className="process-number" aria-hidden="true">0{i+1}</span>
        </li>)}</ol>
      </div><p className="auth-footnote">Bảo hành & sửa chữa thiết bị điện tử</p>
    </aside>
    <main className="auth-main">
      {login?<div className="login-form-group"><BrandLogo className="auth-mobile-logo"/><div className="auth-form-content">{children}</div></div>:<><BrandLogo className="auth-mobile-logo"/><div className="auth-form-content">{children}</div></>}
      <p className="auth-main-footer">TechCare · Thông tin thiết bị luôn trong tầm tay.</p>
    </main>
  </div>;
}
