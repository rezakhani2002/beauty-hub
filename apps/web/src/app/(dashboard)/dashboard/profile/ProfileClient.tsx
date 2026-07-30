'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { User, Phone, Save, ShieldCheck, X, Smartphone } from 'lucide-react';
import { Gender, UserRole } from '@beautyhub/shared';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';

const ROLE_LABELS: Record<string, string> = {
  OWNER: 'مدیر / صاحب سالن',
  RECEPTIONIST: 'منشی',
  SPECIALIST: 'متخصص / پرسنل',
  CLIENT: 'مشتری',
  SUPER_ADMIN: 'مدیر ارشد سیستم',
};

export default function ProfileClient() {
  const { user: authUser, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    gender: Gender.FEMALE as Gender,
  });

  // Phone change state
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [phoneStep, setPhoneStep] = useState<'input' | 'otp'>('input');
  const [newPhone, setNewPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const router = useRouter();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['my-profile'],
    queryFn: async () => {
      const res = await apiClient.get('/auth/me');
      return res.data.data;
    },
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        gender: profile.gender || Gender.FEMALE,
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch('/auth/me', formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      updateUser(formData);
      showToast('پروفایل با موفقیت بروزرسانی شد.', 'success');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'خطا در بروزرسانی پروفایل', 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      showToast('نام و نام خانوادگی الزامی است', 'warning');
      return;
    }
    updateMutation.mutate();
  };

  const avatarSrc = (() => {
    const role = profile?.role || authUser?.role;
    const gender = formData.gender;
    if (role === UserRole.SPECIALIST || role === UserRole.OWNER || role === UserRole.RECEPTIONIST) {
      if (gender === Gender.MALE) return '/avatars/specialist-male.svg';
      return '/avatars/specialist-female.svg';
    }
    if (gender === Gender.MALE) return '/avatars/client-male.svg';
    return '/avatars/client-female.svg';
  })();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px' }}>
        <div className="loading-spinner">در حال بارگذاری...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">پروفایل من</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Avatar & Info Card */}
        <div className="saas-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>
          <div style={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            background: 'var(--color-primary-50)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            border: '3px solid var(--color-primary-200)',
          }}>
            <img
              src={avatarSrc}
              alt="avatar"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>

          <div>
            <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.1rem' }}>
              {profile?.firstName} {profile?.lastName}
            </h3>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: 'var(--color-primary-50)',
              color: 'var(--color-primary-700)',
              padding: '3px 10px',
              borderRadius: '20px',
              fontSize: '0.85rem',
              fontWeight: 500,
            }}>
              <ShieldCheck size={14} />
              {ROLE_LABELS[profile?.role || ''] || profile?.role}
            </span>
          </div>

          <div style={{ width: '100%', borderTop: '1px solid var(--color-border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
              <Phone size={15} />
              <span dir="ltr">{profile?.phone}</span>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="saas-card" style={{ padding: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1rem', color: 'var(--color-text-secondary)' }}>
            ویرایش اطلاعات
          </h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* Gender Selection */}
            <div className="form-group">
              <label className="form-label">جنسیت</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {[
                  { value: Gender.FEMALE, label: 'خانم', emoji: '👩' },
                  { value: Gender.MALE, label: 'آقا', emoji: '👨' },
                ].map(({ value, label, emoji }) => (
                  <label
                    key={value}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      padding: '0.75rem',
                      borderRadius: '10px',
                      border: formData.gender === value
                        ? '2px solid var(--color-primary-500)'
                        : '2px solid var(--color-border)',
                      background: formData.gender === value ? 'var(--color-primary-50)' : 'transparent',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      fontWeight: formData.gender === value ? 600 : 400,
                    }}
                  >
                    <input
                      type="radio"
                      name="gender"
                      value={value}
                      checked={formData.gender === value}
                      onChange={() => setFormData(prev => ({ ...prev, gender: value }))}
                      style={{ display: 'none' }}
                    />
                    <span style={{ fontSize: '1.2rem' }}>{emoji}</span>
                    {label}
                  </label>
                ))}
              </div>
            </div>

            {/* First Name */}
            <div className="form-group">
              <label className="form-label">نام</label>
              <input
                className="input-field"
                type="text"
                value={formData.firstName}
                onChange={e => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                placeholder="نام خود را وارد کنید"
              />
            </div>

            {/* Last Name */}
            <div className="form-group">
              <label className="form-label">نام خانوادگی</label>
              <input
                className="input-field"
                type="text"
                value={formData.lastName}
                onChange={e => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                placeholder="نام خانوادگی خود را وارد کنید"
              />
            </div>

            {/* Phone */}
            <div className="form-group">
              <label className="form-label">شماره موبایل</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="input-field"
                  type="text"
                  value={profile?.phone || ''}
                  readOnly
                  dir="ltr"
                  style={{ opacity: 0.7, cursor: 'not-allowed', background: 'var(--color-neutral-50)', flex: 1 }}
                />
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => { setShowPhoneModal(true); setPhoneStep('input'); setNewPhone(''); setOtpCode(''); }}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  <Smartphone size={16} />
                  تغییر شماره
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={updateMutation.isPending}
              style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Save size={18} />
              {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
            </button>
          </form>
        </div>
      </div>

      {/* Phone Change Modal */}
      {showPhoneModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }}>
          <div className="saas-card" style={{ width: '100%', maxWidth: 420, padding: '2rem', position: 'relative' }}>
            <button
              onClick={() => setShowPhoneModal(false)}
              style={{ position: 'absolute', top: '1rem', left: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--color-primary-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Smartphone size={20} style={{ color: 'var(--color-primary-600)' }} />
              </div>
              <div>
                <h3 style={{ margin: 0 }}>تغییر شماره موبایل</h3>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                  {phoneStep === 'input' ? 'شماره جدید خود را وارد کنید' : `کد تایید به ${newPhone} ارسال شد`}
                </p>
              </div>
            </div>

            {phoneStep === 'input' ? (
              <>
                <div className="form-group">
                  <label className="form-label">شماره موبایل جدید</label>
                  <input
                    className="input-field"
                    type="tel"
                    dir="ltr"
                    placeholder="09xxxxxxxxx"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                  />
                </div>
                <button
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={async () => {
                    if (!newPhone.match(/^09\d{9}$/)) {
                      showToast('شماره موبایل وارد شده معتبر نیست', 'warning'); return;
                    }
                    try {
                      await apiClient.post('/auth/me/request-phone-change', { newPhone });
                      setPhoneStep('otp');
                      showToast('کد تایید به شماره جدید ارسال شد', 'success');
                    } catch (err: any) {
                      showToast(err?.response?.data?.message || 'خطا در ارسال کد', 'error');
                    }
                  }}
                >
                  ارسال کد تایید
                </button>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">کد تایید</label>
                  <input
                    className="input-field"
                    type="text"
                    dir="ltr"
                    placeholder="12345"
                    maxLength={6}
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value)}
                    style={{ letterSpacing: '0.2em', fontSize: '1.2rem', textAlign: 'center' }}
                  />
                </div>
                <button
                  className="btn btn-primary"
                  style={{ width: '100%', marginBottom: '0.5rem' }}
                  onClick={async () => {
                    try {
                      await apiClient.post('/auth/me/confirm-phone-change', { newPhone, code: otpCode });
                      showToast('شماره موبایل با موفقیت تغییر کرد. لطفاً مجدداً وارد شوید.', 'success');
                      setShowPhoneModal(false);
                      // Clear cookies and redirect to login
                      setTimeout(() => {
                        Cookies.remove('accessToken');
                        Cookies.remove('refreshToken');
                        router.push('/staff/login');
                      }, 1500);
                    } catch (err: any) {
                      showToast(err?.response?.data?.message || 'کد تایید اشتباه است', 'error');
                    }
                  }}
                >
                  تایید و تغییر شماره
                </button>
                <button
                  className="btn btn-outline"
                  style={{ width: '100%', fontSize: '0.85rem' }}
                  onClick={() => setPhoneStep('input')}
                >
                  بازگشت و تغییر شماره
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
