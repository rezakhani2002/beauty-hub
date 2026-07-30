'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Store, MapPin, AlignLeft, ShieldCheck, Camera } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export default function SettingsClient() {
  const { user } = useAuth();
  const { showToast } = useToast();
  // Assume the user is a receptionist/owner of a tenant, so we fetch their tenant ID.
  // For MVP, we might just fetch the first tenant they own or pass it from auth.
  // Since we don't have the tenant ID in user context right now, let's assume they are tied to 'rose' for testing, 
  // or we fetch `/tenants/my-tenant`.
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    phone: '',
  });

  const { data: myTenant, isLoading } = useQuery({
    queryKey: ['my-tenant'],
    queryFn: async () => {
      const res = await apiClient.get('/tenants/me');
      const tenant = res.data.data;
      setFormData({
        name: tenant.name || '',
        description: tenant.description || '',
        address: tenant.address || '',
        phone: tenant.phone || '',
      });
      return tenant;
    },
  });

  const updateTenantMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch('/tenants/me', formData);
    },
    onSuccess: () => {
      showToast('تنظیمات با موفقیت ذخیره شد.', 'success');
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || 'خطا در ذخیره تنظیمات';
      showToast(msg, 'error');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenantMutation.mutate();
  };

  if (isLoading) return <div className="loading-spinner">در حال بارگذاری تنظیمات...</div>;

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">تنظیمات پروفایل کسب‌وکار</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', alignItems: 'start' }}>
        
        {/* Profile Logo / Banner Settings */}
        <div className="saas-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ 
            width: '120px', 
            height: '120px', 
            borderRadius: 'var(--radius-full)', 
            background: 'var(--color-primary-50)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            marginBottom: '1rem',
            color: 'var(--color-primary-500)',
            position: 'relative'
          }}>
            <Store size={48} />
            <button className="btn-icon" style={{ position: 'absolute', bottom: 0, right: 0, background: 'var(--bg-surface)', boxShadow: 'var(--shadow-md)' }}>
              <Camera size={18} />
            </button>
          </div>
          <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-neutral-900)' }}>{formData.name || 'نام سالن'}</h3>
          <span className="badge-verified" style={{ background: 'var(--color-success-100)', color: 'var(--color-success-600)', padding: '4px 12px', borderRadius: 'var(--radius-full)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <ShieldCheck size={14} /> تایید شده
          </span>
        </div>

        {/* Form Settings */}
        <div className="saas-card" style={{ padding: '2rem' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Store size={16} /> نام کسب‌وکار</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                شماره تماس
              </label>
              <input 
                type="tel" 
                dir="ltr"
                className="input-field ltr-input" 
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlignLeft size={16} /> توضیحات پروفایل عمومی</label>
              <textarea 
                className="input-field" 
                rows={5}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="این توضیحات در صفحه پروفایل عمومی شما به مشتریان نمایش داده می‌شود..."
              ></textarea>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MapPin size={16} /> آدرس دقیق</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button 
                type="submit" 
                className="search-btn" 
                style={{ padding: '10px 24px' }}
                disabled={updateTenantMutation.isPending}
              >
                {updateTenantMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
