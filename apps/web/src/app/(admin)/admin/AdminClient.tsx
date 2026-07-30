'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Check, X, Building, MapPin, Store, Building2, User, Phone, RefreshCw } from 'lucide-react';
import { TenantType } from '@beautyhub/shared';
import { useToast } from '@/contexts/ToastContext';

export default function AdminClient() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: pendingTenants, isLoading, refetch } = useQuery({
    queryKey: ['admin-pending-tenants'],
    queryFn: async () => {
      const res = await apiClient.get('/tenants/admin/pending');
      return res.data.data;
    }
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.patch(`/tenants/admin/${id}/approve`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-tenants'] });
      showToast('کسب‌وکار با موفقیت تأیید و فعال شد. ✅', 'success');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'خطا در تأیید کسب‌وکار', 'error');
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.patch(`/tenants/admin/${id}/reject`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-tenants'] });
      showToast('درخواست رد شد.', 'warning');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'خطا در رد درخواست', 'error');
    }
  });

  const pendingCount = Array.isArray(pendingTenants)
    ? pendingTenants.length
    : (pendingTenants?.items?.length ?? 0);

  const tenantList = Array.isArray(pendingTenants)
    ? pendingTenants
    : (pendingTenants?.items ?? []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="dashboard-title" style={{ margin: 0 }}>درخواست‌های ثبت کسب‌وکار</h1>
          {pendingCount > 0 && (
            <p style={{ margin: '0.25rem 0 0 0', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
              {pendingCount} درخواست در انتظار بررسی
            </p>
          )}
        </div>
        <button className="btn btn-outline" onClick={() => refetch()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <RefreshCw size={16} />
          بروزرسانی
        </button>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="loading-spinner" style={{ padding: '3rem' }}>در حال بارگذاری...</div>
        ) : tenantList.length === 0 ? (
          <div className="empty-state" style={{ padding: '4rem' }}>
            <Building size={48} className="empty-icon" />
            <h3>هیچ درخواست جدیدی وجود ندارد</h3>
            <p style={{ color: 'var(--color-text-secondary)' }}>تمام درخواست‌ها بررسی شده‌اند.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'rgba(0,0,0,0.02)' }}>
                  <th style={{ padding: '1rem' }}>نام کسب‌وکار</th>
                  <th style={{ padding: '1rem' }}>نوع</th>
                  <th style={{ padding: '1rem' }}>مالک</th>
                  <th style={{ padding: '1rem' }}>موقعیت مکانی</th>
                  <th style={{ padding: '1rem' }}>تاریخ ثبت</th>
                  <th style={{ padding: '1rem', textAlign: 'left' }}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {tenantList.map((tenant: any) => (
                  <tr key={tenant.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>
                      {tenant.name}
                      {tenant.address && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', fontWeight: 400, marginTop: '2px' }}>
                          {tenant.address}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span className={`badge ${tenant.type === TenantType.SALON ? 'badge-pink' : 'badge-blue'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        {tenant.type === TenantType.SALON ? <Store size={14} /> : <Building2 size={14} />}
                        {tenant.type === TenantType.SALON ? 'سالن زیبایی' : 'کلینیک'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {tenant.owner ? (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500, marginBottom: '2px' }}>
                            <User size={14} />
                            {tenant.owner.firstName} {tenant.owner.lastName}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }} dir="ltr">
                            <Phone size={13} />
                            {tenant.owner.phone}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>اطلاعات موجود نیست</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                        <MapPin size={16} />
                        {tenant.city?.name}، {tenant.neighborhood?.name}
                      </div>
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                      {new Date(tenant.createdAt).toLocaleDateString('fa-IR')}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'left' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                          className="btn btn-outline"
                          style={{ color: '#ef4444', borderColor: '#ef4444', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => rejectMutation.mutate(tenant.id)}
                          disabled={rejectMutation.isPending || approveMutation.isPending}
                        >
                          <X size={16} /> رد کردن
                        </button>
                        <button
                          className="btn btn-primary"
                          style={{ backgroundColor: '#10b981', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => approveMutation.mutate(tenant.id)}
                          disabled={rejectMutation.isPending || approveMutation.isPending}
                        >
                          <Check size={16} /> تأیید و فعالسازی
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}



