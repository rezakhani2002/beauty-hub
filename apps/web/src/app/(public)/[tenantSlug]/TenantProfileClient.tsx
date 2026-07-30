'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { MapPin, Phone, Clock, CalendarHeart, ShieldCheck, Star, User } from 'lucide-react';
import Link from 'next/link';
import { TenantType } from '@beautyhub/shared';
import '@/styles/pages/profile.css';

export default function TenantProfileClient({ tenantSlug }: { tenantSlug: string }) {
  const { data: tenant, isLoading, isError } = useQuery({
    queryKey: ['tenant', tenantSlug],
    queryFn: async () => {
      const res = await apiClient.get(`/tenants/${tenantSlug}`);
      return res.data.data;
    },
  });

  const { data: categories, isLoading: isLoadingServices } = useQuery({
    queryKey: ['tenant-catalog', tenant?.id],
    queryFn: async () => {
      const res = await apiClient.get(`/catalog/public/${tenant?.id}`);
      return res.data.data;
    },
    enabled: !!tenant?.id,
  });

  const { data: specialists, isLoading: isLoadingSpecialists } = useQuery({
    queryKey: ['tenant-specialists-public', tenant?.id],
    queryFn: async () => {
      const res = await apiClient.get('/specialists/public', {
        params: { tenantId: tenant?.id },
      });
      return res.data.data;
    },
    enabled: !!tenant?.id,
  });

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-secondary)' }}>
        در حال بارگذاری اطلاعات سالن...
      </div>
    );
  }

  if (isError || !tenant) {
    return (
      <div style={{ padding: '5rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
        کسب‌وکار مورد نظر یافت نشد.
      </div>
    );
  }

  const cityName = tenant.city?.name || '';
  const neighborhoodName = tenant.neighborhood?.name || '';
  const locationString = [cityName, neighborhoodName].filter(Boolean).join('، ');

  return (
    <div className="profile-container">
      {/* Navbar */}
      <nav style={{ background: 'white', borderBottom: '1px solid var(--color-border)', padding: '0.75rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100 }}>
        <Link href="/" style={{ fontWeight: 'bold', color: 'var(--color-primary-600)', fontSize: '1.1rem', textDecoration: 'none' }}>
          بیوتی‌هاب
        </Link>
        <Link href={`/${tenantSlug}/book`} style={{ background: 'var(--color-primary-600)', color: 'white', padding: '0.5rem 1.25rem', borderRadius: 'var(--radius-md)', textDecoration: 'none', fontSize: '0.9rem' }}>
          رزرو نوبت
        </Link>
      </nav>

      {/* Premium Hero Banner */}
      <header
        className="profile-hero"
        style={{
          backgroundImage: tenant.type === TenantType.SALON
            ? 'linear-gradient(135deg, #fce7f3, #fbcfe8)'
            : 'linear-gradient(135deg, #e0e7ff, #c7d2fe)'
        }}
      >
        <div className="profile-hero-content">
          <div className="profile-info">
            {tenant.isVerified && (
              <span className="badge-verified">
                <ShieldCheck size={14} /> تایید شده
              </span>
            )}
            <h1 className="profile-title">{tenant.name}</h1>

            <div className="profile-meta-row">
              {locationString && (
                <div className="meta-item">
                  <MapPin size={16} />
                  <span>{locationString}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="profile-main">

        <div className="profile-content-left">

          {/* About */}
          <section className="section-card">
            <h2 className="section-heading">
              درباره {tenant.type === TenantType.SALON ? 'سالن' : 'کلینیک'}
            </h2>
            <p style={{ color: 'var(--color-neutral-600)', lineHeight: '1.8' }}>
              {tenant.description || 'توضیحات این کسب‌وکار هنوز ثبت نشده است.'}
            </p>
            {(tenant.address || tenant.phone) && (
              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {tenant.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-neutral-700)' }}>
                    <Phone size={18} />
                    <span dir="ltr">{tenant.phone}</span>
                  </div>
                )}
                {tenant.address && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-neutral-700)' }}>
                    <MapPin size={18} />
                    <span>{tenant.address}</span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Services */}
          <section className="section-card">
            <h2 className="section-heading">لیست خدمات</h2>

            {isLoadingServices ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-neutral-500)' }}>
                در حال دریافت خدمات...
              </div>
            ) : !categories || categories.length === 0 ? (
              <p style={{ color: 'var(--color-neutral-500)' }}>هنوز خدمتی ثبت نشده است.</p>
            ) : (
              <div className="categories-list">
                {categories.map((category: any) => (
                  <div key={category.id} className="category-block">
                    <h3 className="category-title">{category.name}</h3>
                    <div className="services-list">
                      {category.services?.map((service: any) => (
                        <div key={service.id} className="service-item">
                          <div className="service-details">
                            <h4>{service.name}</h4>
                          </div>
                          {service.price && (
                            <div className="service-price">
                              {Number(service.price).toLocaleString('fa-IR')} تومان
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Specialists */}
          {!isLoadingSpecialists && specialists && specialists.length > 0 && (
            <section className="section-card">
              <h2 className="section-heading">متخصصین</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '1rem' }}>
                {specialists.map((spec: any) => (
                  <div
                    key={spec.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      background: 'var(--color-surface)',
                      padding: '0.75rem 1.25rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <div style={{
                      width: 40, height: 40, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #fce7f3, #fbcfe8)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <User size={20} color="var(--color-primary-600)" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>
                        {spec.user?.firstName} {spec.user?.lastName}
                      </div>
                      {spec.bio && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          {spec.bio}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

        </div>

        {/* Right Sidebar Widget */}
        <aside className="profile-sidebar-right">
          <div className="booking-widget">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--color-neutral-900)' }}>
              رزرو آنلاین
            </h3>
            <div className="widget-price-info">
              <p>سریع، راحت و بدون نیاز به تماس تلفنی.</p>
            </div>
            <Link href={`/${tenantSlug}/book`} className="book-action-btn">
              <CalendarHeart size={20} />
              شروع رزرو نوبت
            </Link>
          </div>
        </aside>

      </main>
    </div>
  );
}
