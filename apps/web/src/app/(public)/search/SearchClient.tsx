'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Search, MapPin, Star, ShieldCheck, Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { TenantType } from '@beautyhub/shared';
import '@/styles/pages/landing.css';

const GRADIENT_BY_TYPE: Record<string, string> = {
  SALON: 'linear-gradient(135deg, #ffedd5, #fca5a5)',
  CLINIC: 'linear-gradient(135deg, #e0e7ff, #c7d2fe)',
};

const DEFAULT_SALONS = [
  {
    id: 'default-salon-1',
    name: 'سالن زیبایی رز VIP (پیش‌فرض)',
    slug: 'rose-vip-salon',
    type: TenantType.SALON,
    isVerified: true,
    logoUrl: '',
    province: { id: 1, name: 'تهران' },
    city: { id: 1, name: 'تهران' },
    neighborhood: { id: 1, name: 'فرشته' },
    rating: '۴.۹',
  },
];

export default function SearchClient() {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [activeType, setActiveType] = useState<TenantType | ''>('');

  const { data, isLoading } = useQuery({
    queryKey: ['search-tenants', submittedQuery, activeType],
    queryFn: async () => {
      const res = await apiClient.get('/tenants/search', {
        params: {
          limit: 20,
          ...(submittedQuery ? { q: submittedQuery } : {}),
          ...(activeType ? { type: activeType } : {}),
        },
      });
      return res.data.data;
    },
  });

  const tenants = data?.items || [];
  const displayTenants = tenants.length > 0 ? tenants : (!submittedQuery && !activeType ? DEFAULT_SALONS : []);

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '1.5rem' }}>
      {/* Navbar */}
      <nav style={{ marginBottom: '1.5rem' }}>
        <Link href="/" style={{ color: 'var(--color-primary-600)', textDecoration: 'none', fontWeight: 600 }}>
          ← بازگشت به صفحه اصلی
        </Link>
      </nav>

      {/* Search Bar */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{
          flex: 1, minWidth: '240px', display: 'flex', alignItems: 'center', gap: '0.5rem',
          background: 'white', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)',
          padding: '0.5rem 1rem',
        }}>
          <Search size={18} color="var(--color-text-secondary)" />
          <input
            type="text"
            placeholder="نام سالن یا کلینیک..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setSubmittedQuery(query)}
            style={{ border: 'none', outline: 'none', width: '100%', background: 'transparent', fontSize: '1rem', direction: 'rtl' }}
          />
        </div>
        <button
          onClick={() => setSubmittedQuery(query)}
          style={{
            background: 'var(--color-primary-600)', color: 'white',
            border: 'none', borderRadius: 'var(--radius-lg)', padding: '0.5rem 1.5rem',
            fontWeight: 600, cursor: 'pointer', fontSize: '1rem',
          }}
        >
          جستجو
        </button>
      </div>

      {/* Type Filters */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {[
          { label: 'همه', value: '' as TenantType | '' },
          { label: 'سالن زیبایی', value: TenantType.SALON },
          { label: 'کلینیک زیبایی', value: TenantType.CLINIC },
        ].map(opt => (
          <button
            key={opt.label}
            onClick={() => setActiveType(opt.value)}
            style={{
              padding: '0.4rem 1rem', borderRadius: '999px', fontSize: '0.9rem', cursor: 'pointer',
              border: `1px solid ${activeType === opt.value ? 'var(--color-primary-600)' : 'var(--color-border)'}`,
              background: activeType === opt.value ? 'var(--color-primary-600)' : 'white',
              color: activeType === opt.value ? 'white' : 'var(--color-text-secondary)',
              fontWeight: activeType === opt.value ? 600 : 400,
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Results */}
      {isLoading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} color="var(--color-primary-600)" />
        </div>
      ) : displayTenants.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--color-text-secondary)' }}>
          <p style={{ fontSize: '1.1rem' }}>نتیجه‌ای یافت نشد.</p>
          {submittedQuery && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>جستجو برای «{submittedQuery}»</p>
          )}
        </div>
      ) : (
        <>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            {displayTenants.length} مرکز یافت شد
          </p>
          <div className="directory-grid">
            {displayTenants.map((tenant: any) => (
              <div key={tenant.id} className="clinic-card">
                <div
                  className="clinic-cover"
                  style={{
                    backgroundImage: tenant.logoUrl
                      ? `url(${tenant.logoUrl})`
                      : GRADIENT_BY_TYPE[tenant.type] || 'linear-gradient(135deg, #f3f4f6, #e5e7eb)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <div className="clinic-cover-overlay" />
                  <div className="clinic-cover-badges">
                    {tenant.isVerified && (
                      <div className="clinic-badge-verified">
                        <ShieldCheck size={13} /> تایید شده
                      </div>
                    )}
                    <div className="clinic-type-badge">
                      {tenant.type === TenantType.SALON ? 'سالن زیبایی' : 'کلینیک زیبایی'}
                    </div>
                  </div>
                </div>
                <div className="clinic-info">
                  <div className="clinic-header">
                    <h3 className="clinic-name">{tenant.name}</h3>
                    <div className="clinic-rating">
                      <Star size={13} fill="currentColor" /> ۴.۸
                    </div>
                  </div>
                  {(tenant.city?.name || tenant.neighborhood?.name) && (
                    <div className="clinic-location">
                      <MapPin size={14} />
                      {[tenant.city?.name, tenant.neighborhood?.name].filter(Boolean).join('، ')}
                    </div>
                  )}
                  <div className="clinic-tags">
                    <span className="clinic-tag">رزرو آنی</span>
                    <span className="clinic-tag">کیفیت تضمینی</span>
                  </div>
                  <Link href={`/${tenant.slug}`} className="book-btn">
                    <span>رزرو نوبت</span>
                    <ArrowLeft size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
