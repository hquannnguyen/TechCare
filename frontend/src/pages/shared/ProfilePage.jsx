import PageHeading from '../../components/PageHeading';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Save, UserCircle, AlertCircle, Shield, Phone, Mail, MapPin, Sparkles, CheckCircle2 } from 'lucide-react';
import { userApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatDateTime } from '../../utils/format';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const [profileChanged, setProfileChanged] = useState(false);
  const [reloading, setReloading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm();

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName || '',
        phone: user.phone || '',
        address: user.address || '',
      });
    }
  }, [user, reset]);

  const onSubmit = async (data) => {
    if (profileChanged) return;
    setServerError('');
    try {
      const res = await userApi.updateMe({ ...data, expectedUpdatedAt: user.updatedAt });
      refreshUser(res.data);
      toast.success('Đã cập nhật hồ sơ cá nhân thành công!');
    } catch (err) {
      setProfileChanged(err.response?.data?.error === 'PROFILE_CHANGED');
      setServerError(extractErrorMessage(err));
    }
  };

  const reloadProfile = async () => {
    setReloading(true);
    try {
      const res = await userApi.getMe();
      refreshUser(res.data);
      setProfileChanged(false);
      setServerError('');
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setReloading(false);
    }
  };

  const isTech = user?.role === 'TECHNICIAN';


 return <div className="profile-page"><PageHeading title="Hồ sơ cá nhân" description="Thông tin liên hệ để tiếp nhận yêu cầu và bàn giao thiết bị."/>
  <div className="profile-grid"><aside className="profile-identity"><span className="profile-avatar">{user?.fullName?.charAt(0)?.toUpperCase()||'U'}</span><h2>{user?.fullName}</h2><p>{user?.email}</p><span className="profile-role"><Shield size={14}/>{isTech?'Kỹ thuật viên':'Khách hàng'}</span><dl><dt>Ngày tạo tài khoản</dt><dd className="code-text">{formatDateTime(user?.createdAt)}</dd></dl><p className="profile-hint">Thông tin liên hệ giúp kỹ thuật viên trao đổi với bạn trong quá trình sửa chữa.</p></aside>
   <section className="card profile-form"><header><h2 className="section-title">Thông tin liên hệ</h2><p className="section-caption">Các trường có dấu * là bắt buộc.</p></header>
    {serverError && (
      <div role="alert" className="form-error mt-5">
        {serverError}
        {profileChanged && <p className="mt-1">Tải hồ sơ mới nhất sẽ bỏ các chỉnh sửa chưa lưu.</p>}
      </div>
    )}
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="form-stack mt-6">
     <div><label htmlFor="profile-email" className="field-label">Email đăng nhập</label><input id="profile-email" type="email" disabled value={user?.email||''} className="input-field"/><p className="text-xs text-stone-500 mt-2">Email được giữ cố định theo tài khoản.</p></div>
     <div className="form-grid"><div><label htmlFor="fullName" className="field-label">Họ và tên <span>*</span></label><input id="fullName" autoComplete="name" className="input-field" aria-invalid={!!errors.fullName} {...register('fullName',{setValueAs:v=>v?.trim(),minLength:{value:2,message:'Họ tên cần ít nhất 2 ký tự'},required:'Họ và tên không được để trống',maxLength:{value:100,message:'Họ và tên tối đa 100 ký tự'},validate:v=>v.trim().length>0||'Họ và tên không được để trống'})}/>{errors.fullName&&<p className="field-error">{errors.fullName.message}</p>}</div>
      <div><label htmlFor="phone" className="field-label">Số điện thoại <span>*</span></label><input id="phone" type="tel" autoComplete="tel" className="input-field" aria-invalid={!!errors.phone} {...register('phone',{setValueAs:v=>v?.replace(/[ -]/g,''),required:'Số điện thoại không được để trống',pattern:{value:/^\+?[0-9]{9,15}$/,message:'Số điện thoại gồm 9–15 chữ số, có thể bắt đầu bằng +'}})}/>{errors.phone&&<p className="field-error">{errors.phone.message}</p>}</div></div>
     <div><label htmlFor="address" className="field-label">Địa chỉ liên hệ <span className="optional-label">Không bắt buộc</span></label><textarea id="address" autoComplete="street-address" rows={3} className="input-field" placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" {...register('address',{maxLength:{value:500,message:'Địa chỉ tối đa 500 ký tự'}})}/>{errors.address&&<p className="field-error">{errors.address.message}</p>}</div>
     <div className="profile-save flex-wrap gap-3">
       {profileChanged ? (
         <button type="button" className="btn-secondary w-full sm:w-auto" disabled={reloading} onClick={reloadProfile}>
           {reloading ? 'Đang tải…' : 'Tải hồ sơ mới nhất'}
         </button>
       ) : (
         <button type="button" className="btn-secondary w-full sm:w-auto" disabled={isSubmitting || (!isDirty && !serverError)} onClick={() => { reset(); setServerError(''); }}>Khôi phục thông tin đã lưu</button>
       )}
       <button type="submit" className="btn-primary" disabled={isSubmitting || profileChanged} aria-busy={isSubmitting}><Save size={17}/>{isSubmitting?'Đang lưu…':'Lưu thay đổi'}</button></div>
    </form>
   </section>
  </div>
 </div>;
}
