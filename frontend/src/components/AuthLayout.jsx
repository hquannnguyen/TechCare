import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ClipboardCheck, MessageSquareText, PackageCheck, Wrench, Pause, Play } from 'lucide-react';
import BrandLogo from './BrandLogo';
import MotionIcon from './MotionIcon';
const steps = [
  { icon:ClipboardCheck, title:'Gửi yêu cầu', text:'Chọn thiết bị và mô tả tình trạng cần kiểm tra.' },
  { icon:MessageSquareText, title:'Quyết định báo giá', text:'Xem chẩn đoán và chi phí trước khi đồng ý sửa chữa.' },
  { icon:Wrench, title:'Theo dõi xử lý', text:'Mỗi thay đổi đều có thời điểm và ghi chú.' },
  { icon:PackageCheck, title:'Nhận lại thiết bị', text:'Lưu lại lịch sử sửa chữa sau khi bàn giao.' },
];
export default function AuthLayout() {
  const [paused, setPaused] = useState(false);
  const [interactedRoute, setInteractedRoute] = useState(null);
  const main = useRef(null);
  const location = useLocation();
  const register = location.pathname === '/register';
  useEffect(() => {
    if (!location.state?.authFormTransition) return;
    const heading = main.current?.querySelector('h1');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }, [location.key]);
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return <div className={`auth-layout ${register ? 'auth-layout-register' : 'auth-layout-login'}`}>
    <aside className="auth-aside"><BrandLogo />
      <div className="auth-intro"><h2>Chăm sóc thiết bị.<br /><span className="login-process-headline">Rõ ràng từng bước.</span></h2>
        <p>Từ lần kiểm tra đầu tiên đến khi nhận lại máy, mọi thông tin sửa chữa đều ở cùng một nơi.</p>
        <div className="login-process-toolbar"><span>Quy trình sửa chữa</span><button type="button" className="login-motion-toggle" aria-pressed={paused} aria-label={paused ? 'Tiếp tục hiệu ứng quy trình' : 'Tạm dừng hiệu ứng quy trình'} onClick={() => setPaused(value => !value)}><MotionIcon active={paused} first={<Pause size={13}/>} second={<Play size={13}/>} /><span>{paused ? 'Tiếp tục' : 'Tạm dừng'}</span></button></div>
        <ol className="auth-process login-process-motion" data-paused={paused || hidden}>{steps.map(({icon:Icon,title,text},i)=><li key={title} style={{ '--step-delay': `${i * 3}s` }}>
          <span className="process-icon"><Icon size={20} strokeWidth={1.6} aria-hidden="true"/></span>
          {i < steps.length - 1 && <span className="process-connector" aria-hidden="true" />}
          <div><h3>{title}</h3><p>{text}</p></div><span className="process-number" aria-hidden="true">0{i+1}</span>
        </li>)}</ol>
      </div><p className="auth-footnote">Bảo hành & sửa chữa thiết bị điện tử</p>
    </aside>
    <main key={location.pathname} ref={main} className="auth-main" data-interacted={interactedRoute === location.key} onFocusCapture={event => {
      if (event.target.matches('input,textarea,select,button,a')) setInteractedRoute(location.key);
    }}>
      <div className="login-form-group"><BrandLogo className="auth-mobile-logo"/><div className="auth-form-content"><Outlet /></div></div>
      <p className="auth-main-footer">TechCare · Thông tin thiết bị luôn trong tầm tay.</p>
    </main>
  </div>;
}
