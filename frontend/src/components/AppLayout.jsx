import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Laptop, ClipboardList, BarChart3, Layers, BookOpen, LogOut, Menu, X, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/axiosClient';
import BrandLogo from './BrandLogo';
import Modal from './Modal';
import NotificationBell from './NotificationBell';
import { ConfirmProvider } from './ConfirmProvider';

export default function AppLayout() {
  const {user,logout}=useAuth();
  const navigate=useNavigate(),location=useLocation(),toast=useToast();
  const [mobileOpen,setMobileOpen]=useState(false),[leaving,setLeaving]=useState(false);
  const [guideOpen,setGuideOpen]=useState(false);
  const mobileMenuRef=useRef(null), guideReturnRef=useRef(null);
  useEffect(()=>{ window.scrollTo({top:0,left:0}); },[location.pathname]);
  function openGuide(event) {
    guideReturnRef.current=mobileOpen?mobileMenuRef.current:event.currentTarget;
    setMobileOpen(false);setGuideOpen(true);
  }
  function closeGuide() {
    setGuideOpen(false);
    requestAnimationFrame(()=>guideReturnRef.current?.focus());
  }
  const isTech=user?.role==='TECHNICIAN';
  const nav=isTech?[
    ['/tech/dashboard','Tổng quan',BarChart3],['/tech/requests','Phiếu sửa chữa',ClipboardList],
    ['/tech/devices','Hồ sơ thiết bị',Laptop],['/tech/categories','Danh mục thiết bị',Layers],
  ]:[['/customer/devices','Thiết bị của tôi',Laptop],['/customer/requests','Yêu cầu sửa chữa',ClipboardList]];
  const title=location.pathname==='/profile'?'Hồ sơ cá nhân':nav.find(([path])=>location.pathname.startsWith(path))?.[1]||'TechCare';
  async function handleLogout() {
    setLeaving(true);
    try { await logout();toast.info('Đã đăng xuất.');navigate('/login'); }
    catch(err) { toast.error(extractErrorMessage(err)); } finally { setLeaving(false); }
  }
  const sidebar=<div className="sidebar-body">
    <div className="sidebar-brand"><BrandLogo/><span>Bảo hành & sửa chữa</span></div>
    <p className="sidebar-label">{isTech?'Kỹ thuật viên':'Khách hàng'}</p><nav aria-label="Điều hướng chính" className="sidebar-nav">{nav.map(([to,label,Icon])=><NavLink key={to} to={to} onClick={()=>setMobileOpen(false)} className={({isActive})=>`nav-item ${isActive?'is-active':''}`}><span className="nav-icon"><Icon size={17} strokeWidth={1.8} aria-hidden="true"/></span>{label}</NavLink>)}</nav>
    <div className="sidebar-bottom">
      <button className="sidebar-guide" onClick={openGuide} aria-haspopup="dialog">
        <BookOpen size={19} strokeWidth={1.7} aria-hidden="true"/><span><strong>Hướng dẫn quy trình</strong><small>Từ tiếp nhận đến bàn giao</small></span><ChevronRight size={15} aria-hidden="true"/>
      </button>
      <button className="nav-item w-full" onClick={handleLogout} disabled={leaving} aria-busy={leaving}><LogOut size={18}/>{leaving?'Đang đăng xuất…':'Đăng xuất'}</button>
    </div>
  </div>;
  return <div className="app-shell"><a className="skip-link" href="#main-content">Bỏ qua điều hướng</a>
    <aside className="desktop-sidebar">{sidebar}</aside>
    {mobileOpen&&<Modal className="drawer-dialog" label="Điều hướng" onClose={()=>setMobileOpen(false)}><div className="mobile-sidebar">{sidebar}<button className="drawer-close icon-button" aria-label="Đóng điều hướng" onClick={()=>setMobileOpen(false)}><X size={19}/></button></div></Modal>}
    {guideOpen&&<Modal label="Hướng dẫn quy trình sửa chữa" onClose={closeGuide}><section className="service-guide">
      <header><h2>Quy trình sửa chữa</h2><button className="icon-button" aria-label="Đóng hướng dẫn" onClick={closeGuide}><X size={19}/></button></header>
      <p className="section-caption">Mỗi lần chuyển trạng thái đều được lưu thời điểm và ghi chú trong phiếu.</p>
      <ol>{[
        ['Gửi yêu cầu', 'Khách hàng chọn thiết bị đã đăng ký, mô tả lỗi và mức độ ảnh hưởng. Phiếu bắt đầu ở trạng thái Chờ tiếp nhận.'],
        ['Kiểm tra & báo giá', 'Kỹ thuật viên ghi kết quả kiểm tra, nguyên nhân, tình trạng bảo hành và chi phí dự kiến.'],
        ['Phản hồi & sửa chữa', 'Khách đồng ý báo giá để chuyển sang Đang sửa chữa. Nếu từ chối, yêu cầu kết thúc và vẫn được lưu trong lịch sử.'],
        ['Hoàn thành & bàn giao', 'Kỹ thuật viên ghi kết quả sửa chữa, cập nhật Đã sửa xong, sau đó xác nhận Đã bàn giao khi khách nhận lại thiết bị.'],
      ].map(([heading,description],i)=><li key={heading}><span className="service-step" aria-hidden="true">{i+1}</span><div><h3>{heading}</h3><p>{description}</p></div></li>)}</ol>
      <button className="btn-primary" onClick={closeGuide}>Đã hiểu</button>
    </section></Modal>}
    <div className="app-body"><header className="app-topbar"><div className="topbar-path"><button ref={mobileMenuRef} className="icon-button mobile-menu" aria-label="Mở điều hướng" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(true)}><Menu size={21}/></button><span className="breadcrumb-root">TechCare</span><ChevronRight className="breadcrumb-root" size={14}/><span className="truncate">{title}</span></div>
      <div className="topbar-actions">
        <NotificationBell />
        <NavLink to="/profile" aria-label={`Mở hồ sơ cá nhân của ${user?.fullName||'bạn'}`} className={({isActive})=>`topbar-account ${isActive?'is-active':''}`}>
          <span className="topbar-account-copy"><strong>{user?.fullName}</strong><small>{isTech?'Kỹ thuật viên':'Khách hàng'}</small></span>
          <span className="avatar" aria-hidden="true">{user?.fullName?.charAt(0)?.toUpperCase()}</span>
        </NavLink>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className="page-shell">
      <ConfirmProvider key={location.pathname}><div className="route-stage"><Outlet/></div></ConfirmProvider>
    </main>
    <footer className="app-footer"><span>TechCare</span><span>Bảo hành & sửa chữa thiết bị điện tử</span></footer></div>
  </div>;
}
