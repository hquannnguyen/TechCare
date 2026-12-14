import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { LoaderCircle } from 'lucide-react';
import AuthSwitchLink from '../../components/AuthSwitchLink';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';

const registrationFields = ['fullName', 'email', 'password', 'phone', 'address'];
const passwordSizeMessage = 'Mật khẩu không được vượt quá 72 byte UTF-8.';

export default function RegisterPage() {
  const {register:registerAccount}=useAuth();
  const navigate=useNavigate(), toast=useToast();
  const [serverError,setServerError]=useState('');
  const {register,handleSubmit,setError,watch,formState:{errors,isSubmitting}}=useForm();
  async function submit(data) {
    setServerError('');
    try { const {fullName,email,password,phone,address}=data; await registerAccount({fullName,email,password,phone,address});toast.success('Đăng ký tài khoản thành công! Chào mừng bạn.');navigate('/customer/devices',{replace:true}); }
    catch(err) {
      const fieldErrors = err.response?.data?.fieldErrors;
      const fields = registrationFields.filter(field => fieldErrors?.[field]);
      fields.forEach((field, index) => setError(field, {
        type: 'server', message: fieldErrors[field],
      }, { shouldFocus: index === 0 }));
      const message = extractErrorMessage(err);
      if (!fields.some(field => fieldErrors[field] === message)) setServerError(message);
    }
  }
  const fieldError=name=>errors[name]&&<p id={`${name}-error`} className="field-error">{errors[name].message}</p>;
  const a11y=name=>({'aria-invalid':!!errors[name],'aria-describedby':errors[name]?`${name}-error`:undefined});
  return <>
    <div className="auth-form-heading"><h1>Bắt đầu cùng TechCare.</h1><p>Tạo tài khoản khách hàng để lưu thiết bị, gửi yêu cầu và theo dõi từng lần sửa chữa.</p></div>
    {serverError&&<div className="form-error" role="alert">{serverError}</div>}
    <form onSubmit={handleSubmit(submit)} className="form-stack" noValidate>
      <div><label htmlFor="fullName" className="field-label">Họ và tên <span>*</span></label><input id="fullName" autoComplete="name" className="input-field" placeholder="Nguyễn Minh Anh" {...a11y('fullName')} {...register('fullName',{setValueAs:v=>v?.trim(),minLength:{value:2,message:'Họ tên cần ít nhất 2 ký tự'},required:'Vui lòng nhập họ và tên',maxLength:{value:100,message:'Họ tên tối đa 100 ký tự'}})}/>{fieldError('fullName')}</div>
      <div className="form-grid">
        <div><label htmlFor="email" className="field-label">Email <span>*</span></label><input id="email" type="email" autoComplete="email" className="input-field" placeholder="ban@example.com" {...a11y('email')} {...register('email',{setValueAs: value => value?.trim().toLowerCase(),required:'Vui lòng nhập email',maxLength:{value:150,message:'Email tối đa 150 ký tự'},pattern:{value:/^[^\s@]+@[^\s@]+\.[^\s@]+$/,message:'Email không hợp lệ'}})}/>{fieldError('email')}</div>
        <div><label htmlFor="phone" className="field-label">Số điện thoại <span>*</span></label><input id="phone" type="tel" autoComplete="tel" className="input-field" placeholder="0912345678" {...a11y('phone')} {...register('phone',{setValueAs:v=>v?.replace(/[ -]/g,''),required:'Vui lòng nhập số điện thoại',pattern:{value:/^\+?[0-9]{9,15}$/,message:'SĐT gồm 9–15 chữ số'}})}/>{fieldError('phone')}</div>
      </div>
      <div className="form-grid">
        <div><label htmlFor="password" className="field-label">Mật khẩu <span>*</span></label><input id="password" type="password" autoComplete="new-password" className="input-field" placeholder="Ít nhất 8 ký tự" {...a11y('password')} {...register('password',{
          required: 'Vui lòng nhập mật khẩu',
          minLength: { value: 8, message: 'Mật khẩu tối thiểu 8 ký tự' },
          validate: {
            nonBlank: value => value.trim().length > 0 || 'Mật khẩu không được để trống',
            byteLength: value => new TextEncoder().encode(value).length <= 72 || passwordSizeMessage,
          },
        })}/>{fieldError('password')}</div>
        <div><label htmlFor="confirmPassword" className="field-label">Nhập lại mật khẩu <span>*</span></label><input id="confirmPassword" type="password" autoComplete="new-password" className="input-field" placeholder="Xác nhận mật khẩu" {...a11y('confirmPassword')} {...register('confirmPassword',{required:'Vui lòng xác nhận mật khẩu',validate:value=>value===watch('password')||'Mật khẩu xác nhận không khớp'})}/>{fieldError('confirmPassword')}</div>
      </div>
      <div><label htmlFor="address" className="field-label">Địa chỉ liên hệ <span className="optional-label">Không bắt buộc</span></label><textarea id="address" rows={2} autoComplete="street-address" className="input-field" placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" {...a11y('address')} {...register('address',{maxLength:{value:500,message:'Địa chỉ tối đa 500 ký tự'}})}/>{fieldError('address')}</div>
      <button disabled={isSubmitting} aria-busy={isSubmitting} className="btn-primary w-full">{isSubmitting&&<LoaderCircle size={18} className="loading-spin"/>}{isSubmitting?'Đang tạo tài khoản…':'Tạo tài khoản'}</button>
    </form><p className="auth-switch">Đã có tài khoản? <AuthSwitchLink to="/login">Đăng nhập</AuthSwitchLink></p>
  </>;
}
