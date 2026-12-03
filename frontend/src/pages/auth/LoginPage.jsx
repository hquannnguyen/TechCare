import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import AuthSwitchLink from '../../components/AuthSwitchLink';
import MotionIcon from '../../components/MotionIcon';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/axiosClient';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error,setError] = useState(params.get('expired') ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : '');
  const [visible,setVisible] = useState(false);
  const submitting = useRef(false);
  const {register,handleSubmit,formState:{errors,isSubmitting}} = useForm();
  async function submit(data) {
    if (submitting.current) return;
    submitting.current = true;
    setError('');
    try { const user=await login(data); navigate(user.role==='TECHNICIAN'?'/tech/dashboard':'/customer/devices',{replace:true}); }
    catch(err) { setError(extractErrorMessage(err)); }
    finally { submitting.current = false; }
  }
  return <>
    <div className="auth-form-heading"><h1>Chào mừng trở lại.</h1><p>Đăng nhập để quản lý thiết bị và theo dõi yêu cầu sửa chữa.</p></div>
    {error&&<div role="alert" className="form-error">{error}</div>}
    <form onSubmit={event => {
      if (submitting.current) { event.preventDefault(); return; }
      handleSubmit(submit)(event);
    }} noValidate className="login-form login-loading-region" aria-busy={isSubmitting}>
      {isSubmitting && <div className="login-loading-panel" role="status" aria-live="polite">
        <img src="/brand/logo-compact.png" width="64" height="64" alt="" className="login-loading-mark" />
        <strong>Đang đăng nhập…</strong><p>Vui lòng chờ trong giây lát.</p>
        <span className="login-loading-track" aria-hidden="true"><span /></span>
      </div>}
      <div><label htmlFor="email" className="field-label">Email</label>
        <input id="email" type="email" autoComplete="username" readOnly={isSubmitting} className="input-field" placeholder="ban@example.com" aria-invalid={!!errors.email} aria-describedby={errors.email?'email-error':undefined}
          {...register('email',{setValueAs: value => value?.trim().toLowerCase(),required:'Vui lòng nhập email',pattern:{value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/,message:'Email không hợp lệ'}})}/>
        {errors.email&&<p id="email-error" className="field-error">{errors.email.message}</p>}
      </div>
      <div><label htmlFor="password" className="field-label">Mật khẩu</label>
        <div className="relative"><input id="password" type={visible?'text':'password'} autoComplete="current-password" readOnly={isSubmitting} className="input-field pr-12" placeholder="Nhập mật khẩu" aria-invalid={!!errors.password} aria-describedby={errors.password?'password-error':undefined}
          {...register('password',{required:'Vui lòng nhập mật khẩu'})}/>
          <button type="button" disabled={isSubmitting} className="password-toggle" aria-label={visible?'Ẩn mật khẩu':'Hiện mật khẩu'} aria-pressed={visible} onClick={()=>setVisible(!visible)}><MotionIcon active={visible} first={<Eye size={18}/>} second={<EyeOff size={18}/>} /></button>
        </div>{errors.password&&<p id="password-error" className="field-error">{errors.password.message}</p>}
      </div>
      <button className="btn-primary login-submit w-full" disabled={isSubmitting}>{isSubmitting&&<LoaderCircle className="loading-spin" size={18}/>} {isSubmitting?'Đang đăng nhập…':'Đăng nhập'}{!isSubmitting&&<ArrowRight className="login-submit-arrow" size={17} aria-hidden="true"/>}</button>
    </form>
    <p className="auth-switch">Chưa có tài khoản? <AuthSwitchLink to="/register" disabled={isSubmitting}>Tạo tài khoản</AuthSwitchLink></p>
  </>;
}
