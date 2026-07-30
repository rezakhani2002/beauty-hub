'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { TenantType, Gender } from '@beautyhub/shared';
import { AlertCircle, Store, MapPin, Building2 } from 'lucide-react';
import Link from 'next/link';

export default function RegisterClient() {
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    type: TenantType.SALON,
    ownerPhone: '',
    ownerFirstName: '',
    ownerLastName: '',
    ownerGender: Gender.FEMALE,
    provinceId: '',
    cityId: '',
    districtId: '',
    neighborhoodId: '',
    address: '',
  });

  // Fetch Provinces
  const { data: provinces } = useQuery({
    queryKey: ['provinces'],
    queryFn: async () => {
      const res = await apiClient.get('/locations/provinces');
      return res.data.data;
    }
  });

  // Fetch Cities when province is selected
  const { data: cities } = useQuery({
    queryKey: ['cities', formData.provinceId],
    queryFn: async () => {
      const res = await apiClient.get(`/locations/provinces/${formData.provinceId}/cities`);
      return res.data.data;
    },
    enabled: !!formData.provinceId
  });

  // Fetch Districts when city is selected
  const { data: districts } = useQuery({
    queryKey: ['districts', formData.cityId],
    queryFn: async () => {
      const res = await apiClient.get(`/locations/cities/${formData.cityId}/districts`);
      return res.data.data;
    },
    enabled: !!formData.cityId
  });

  // Fetch Neighborhoods when district is selected
  const { data: neighborhoods } = useQuery({
    queryKey: ['neighborhoods', formData.districtId],
    queryFn: async () => {
      const res = await apiClient.get(`/locations/districts/${formData.districtId}/neighborhoods`);
      return res.data.data;
    },
    enabled: !!formData.districtId
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: formData.name,
        type: formData.type,
        ownerPhone: formData.ownerPhone,
        ownerFirstName: formData.ownerFirstName,
        ownerLastName: formData.ownerLastName,
        ownerGender: formData.ownerGender,
        provinceId: Number(formData.provinceId),
        cityId: parseInt(formData.cityId),
        districtId: parseInt(formData.districtId),
        neighborhoodId: parseInt(formData.neighborhoodId),
        address: formData.address,
      };
      const res = await apiClient.post('/tenants/public-register', payload);
      return res.data;
    },
    onSuccess: () => {
      setSuccess(true);
      setErrorMsg('');
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'خطا در ثبت نام. لطفا مجددا تلاش کنید.');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.ownerPhone || !formData.ownerFirstName || !formData.ownerLastName || !formData.cityId || !formData.districtId || !formData.neighborhoodId) {
      setErrorMsg('تکمیل فیلدهای ستاره‌دار الزامی است.');
      return;
    }
    registerMutation.mutate();
  };

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card card" style={{ textAlign: 'center', maxWidth: '520px' }}>
          {/* Success Icon */}
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(16,185,129,0.12), rgba(5,150,105,0.18))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.5rem',
          }}>
            <Store size={40} style={{ color: '#059669' }} />
          </div>

          <h2 style={{ marginBottom: '0.5rem' }}>درخواست شما با موفقیت ثبت شد! 🎉</h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '2rem', lineHeight: 1.8 }}>
            اطلاعات کسب‌وکار شما دریافت شد و توسط تیم بیوتی‌هاب بررسی خواهد شد.
          </p>

          {/* Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', textAlign: 'right', marginBottom: '2rem' }}>
            {[
              { step: '۱', title: 'وارد حساب خود شوید', desc: 'با همین شماره موبایلی که در فرم وارد کردید وارد شوید', done: false },
              { step: '۲', title: 'منتظر تأیید بمانید', desc: 'پس از تأیید توسط تیم ما، پنل مدیریت شما فعال می‌شود', done: false },
              { step: '۳', title: 'پنل خود را تنظیم کنید', desc: 'خدمات، پرسنل و ساعات کاری سالن خود را اضافه کنید', done: false },
            ].map(({ step, title, desc }) => (
              <div key={step} style={{
                display: 'flex', gap: '1rem', alignItems: 'flex-start',
                padding: '0.85rem 1rem', borderRadius: '10px',
                background: 'rgba(0,0,0,0.025)',
                border: '1px solid var(--color-border)',
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: 'var(--color-primary-100)', color: 'var(--color-primary-700)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: '0.9rem',
                }}>{step}</div>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: '2px' }}>{title}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <Link href="/staff/login" className="btn btn-primary" style={{ width: '100%', marginBottom: '0.75rem', display: 'block' }}>
            ورود به حساب کاربری
          </Link>
          <Link href="/" className="btn btn-outline" style={{ width: '100%', display: 'block' }}>
            بازگشت به صفحه اصلی
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container" style={{ maxWidth: '600px' }}>
      <div className="auth-card card">
        <div className="auth-header">
          <h1>ثبت کسب‌وکار جدید</h1>
          <p>به جمع بهترین سالن‌ها و کلینیک‌های بیوتی‌هاب بپیوندید.</p>
        </div>

        {errorMsg && (
          <div className="error-banner">
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>نام سالن/کلینیک *</label>
            <input
              type="text"
              className="input-field"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>نوع کسب‌وکار</label>
            <div className="filter-group">
              <button
                type="button"
                className={`btn w-full ${formData.type === TenantType.SALON ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFormData({ ...formData, type: TenantType.SALON })}
              >
                <Store size={18} style={{ marginLeft: 8 }} />
                سالن زیبایی
              </button>
              <button
                type="button"
                className={`btn w-full ${formData.type === TenantType.CLINIC ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFormData({ ...formData, type: TenantType.CLINIC })}
              >
                <Building2 size={18} style={{ marginLeft: 8 }} />
                کلینیک پوست و مو
              </button>
            </div>
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>جنسیت مالک *</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                className={`btn ${formData.ownerGender === Gender.FEMALE ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFormData({ ...formData, ownerGender: Gender.FEMALE })}
                style={{
                  backgroundColor: formData.ownerGender === Gender.FEMALE ? 'var(--color-primary-50)' : 'transparent',
                  color: formData.ownerGender === Gender.FEMALE ? 'var(--color-primary-600)' : 'var(--color-text)',
                  borderColor: formData.ownerGender === Gender.FEMALE ? 'var(--color-primary-200)' : 'var(--color-border)',
                }}
              >
                خانم 👩
              </button>
              <button
                type="button"
                className={`btn ${formData.ownerGender === Gender.MALE ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFormData({ ...formData, ownerGender: Gender.MALE })}
                style={{
                  backgroundColor: formData.ownerGender === Gender.MALE ? 'var(--color-primary-50)' : 'transparent',
                  color: formData.ownerGender === Gender.MALE ? 'var(--color-primary-600)' : 'var(--color-text)',
                  borderColor: formData.ownerGender === Gender.MALE ? 'var(--color-primary-200)' : 'var(--color-border)',
                }}
              >
                آقا 👨
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>نام مالک *</label>
            <input
              type="text"
              className="input-field"
              value={formData.ownerFirstName}
              onChange={(e) => setFormData({ ...formData, ownerFirstName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>نام خانوادگی مالک *</label>
            <input
              type="text"
              className="input-field"
              value={formData.ownerLastName}
              onChange={(e) => setFormData({ ...formData, ownerLastName: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>شماره موبایل مالک *</label>
            <input
              type="tel"
              dir="ltr"
              placeholder="09123456789"
              className="input-field ltr-input"
              value={formData.ownerPhone}
              onChange={(e) => setFormData({ ...formData, ownerPhone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>استان *</label>
            <select 
              className="input-field"
              value={formData.provinceId}
              onChange={(e) => setFormData({ ...formData, provinceId: e.target.value, cityId: '', districtId: '', neighborhoodId: '' })}
            >
              <option value="">انتخاب کنید...</option>
              {provinces?.map((p: any) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>شهر *</label>
            <select 
              className="input-field"
              value={formData.cityId}
              onChange={(e) => setFormData({ ...formData, cityId: e.target.value, districtId: '', neighborhoodId: '' })}
              disabled={!formData.provinceId}
            >
              <option value="">انتخاب کنید...</option>
              {cities?.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>منطقه *</label>
            <select 
              className="input-field"
              value={formData.districtId}
              onChange={(e) => setFormData({ ...formData, districtId: e.target.value, neighborhoodId: '' })}
              disabled={!formData.cityId}
            >
              <option value="">انتخاب کنید...</option>
              {districts?.map((d: any) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>محله *</label>
            <select 
              className="input-field"
              value={formData.neighborhoodId}
              onChange={(e) => setFormData({ ...formData, neighborhoodId: e.target.value })}
              disabled={!formData.districtId}
            >
              <option value="">انتخاب کنید...</option>
              {neighborhoods?.map((n: any) => (
                <option key={n.id} value={n.id}>{n.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>آدرس دقیق</label>
            <textarea
              className="input-field"
              rows={3}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-large" 
            style={{ gridColumn: '1 / -1', marginTop: '1rem' }}
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending ? 'در حال ثبت...' : 'ثبت درخواست'}
          </button>
        </form>

        <div className="auth-footer">
          <p>قبلاً ثبت‌نام کرده‌اید؟</p>
          <Link href="/login" className="btn-link">ورود به پنل مدیریت</Link>
        </div>
      </div>
    </div>
  );
}
