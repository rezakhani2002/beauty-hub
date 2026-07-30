'use client';

import Link from 'next/link';
import '@/styles/pages/landing.css';
import '@/styles/pages/hero3d.css';
import RippleDotsCanvas from '@/components/landing/RippleDotsCanvas';
import {
  Search,
  MapPin,
  Sparkles,
  Scissors,
  Syringe,
  ShieldCheck,
  Loader2,
  ChevronDown,
  X,
  ArrowLeft,
  Clock,
  Star,
  LogIn,
  Zap,
  Shield,
  CalendarCheck,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { TenantType } from '@beautyhub/shared';
import { useState } from 'react';

const GRADIENT_BY_TYPE: Record<string, string> = {
  SALON: 'linear-gradient(135deg, #dbeafe, #93c5fd)',
  CLINIC: 'linear-gradient(135deg, #d1fae5, #6ee7b7)',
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
    tags: ['رزرو آنی', 'خدمات VIP', 'تضمین کیفیت'],
  },
];

export default function LandingPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeType, setActiveType] = useState<TenantType | ''>('');
  const [submittedQuery, setSubmittedQuery] = useState('');

  // Location filter state
  const [selectedProvinceId, setSelectedProvinceId] = useState<number | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [selectedDistrictId, setSelectedDistrictId] = useState<number | null>(null);
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<number | null>(null);

  // Applied location filters (submitted)
  const [appliedFilters, setAppliedFilters] = useState({
    provinceId: null as number | null,
    cityId: null as number | null,
    districtId: null as number | null,
    neighborhoodId: null as number | null,
  });

  // Fetch provinces
  const { data: provincesData } = useQuery({
    queryKey: ['provinces'],
    queryFn: async () => {
      const res = await apiClient.get('/locations/provinces');
      return res.data.data as Array<{ id: number; name: string }>;
    },
  });

  // Fetch cities when province is selected
  const { data: citiesData } = useQuery({
    queryKey: ['cities', selectedProvinceId],
    queryFn: async () => {
      const res = await apiClient.get(`/locations/provinces/${selectedProvinceId}/cities`);
      return res.data.data as Array<{ id: number; name: string }>;
    },
    enabled: !!selectedProvinceId,
  });

  // Fetch districts when city is selected
  const { data: districtsData } = useQuery({
    queryKey: ['districts', selectedCityId],
    queryFn: async () => {
      const res = await apiClient.get(`/locations/cities/${selectedCityId}/districts`);
      return res.data.data as Array<{ id: number; name: string }>;
    },
    enabled: !!selectedCityId,
  });

  // Fetch neighborhoods when district is selected
  const { data: neighborhoodsData } = useQuery({
    queryKey: ['neighborhoods', selectedDistrictId],
    queryFn: async () => {
      const res = await apiClient.get(`/locations/districts/${selectedDistrictId}/neighborhoods`);
      return res.data.data as Array<{ id: number; name: string }>;
    },
    enabled: !!selectedDistrictId,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['tenants-featured', submittedQuery, activeType, appliedFilters],
    queryFn: async () => {
      const res = await apiClient.get('/tenants/search', {
        params: {
          limit: 8,
          ...(submittedQuery ? { q: submittedQuery } : {}),
          ...(activeType ? { type: activeType } : {}),
          ...(appliedFilters.provinceId ? { provinceId: appliedFilters.provinceId } : {}),
          ...(appliedFilters.cityId ? { cityId: appliedFilters.cityId } : {}),
          ...(appliedFilters.districtId ? { districtId: appliedFilters.districtId } : {}),
          ...(appliedFilters.neighborhoodId ? { neighborhoodId: appliedFilters.neighborhoodId } : {}),
        },
      });
      return res.data.data;
    },
  });

  const tenants = data?.items || [];
  const displayTenants = tenants.length > 0 ? tenants : DEFAULT_SALONS;

  const handleSearch = () => {
    setSubmittedQuery(searchQuery);
    setAppliedFilters({
      provinceId: selectedProvinceId,
      cityId: selectedCityId,
      districtId: selectedDistrictId,
      neighborhoodId: selectedNeighborhoodId,
    });
  };

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value ? parseInt(e.target.value, 10) : null;
    setSelectedProvinceId(id);
    setSelectedCityId(null);
    setSelectedDistrictId(null);
    setSelectedNeighborhoodId(null);
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value ? parseInt(e.target.value, 10) : null;
    setSelectedCityId(id);
    setSelectedDistrictId(null);
    setSelectedNeighborhoodId(null);
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value ? parseInt(e.target.value, 10) : null;
    setSelectedDistrictId(id);
    setSelectedNeighborhoodId(null);
  };

  const handleNeighborhoodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value ? parseInt(e.target.value, 10) : null;
    setSelectedNeighborhoodId(id);
  };

  const clearAllFilters = () => {
    setSelectedProvinceId(null);
    setSelectedCityId(null);
    setSelectedDistrictId(null);
    setSelectedNeighborhoodId(null);
    setSearchQuery('');
    setSubmittedQuery('');
    setAppliedFilters({ provinceId: null, cityId: null, districtId: null, neighborhoodId: null });
    setActiveType('');
  };

  const hasActiveFilters = selectedProvinceId || selectedCityId || selectedDistrictId || selectedNeighborhoodId || submittedQuery || activeType;

  const provinces = provincesData || [];
  const cities = citiesData || [];

  return (
    <main className="snap-container">

      {/* ============================
          Section 1: Hero + 3 Cards
          ============================ */}
      <section className="snap-section hero-3d-wrapper">
        <div className="hero-3d-overlay" style={{ position: 'relative', height: '100%', pointerEvents: 'auto', justifyContent: 'center' }}>
          <div className="hero-3d-text" style={{ textAlign: 'center', maxWidth: '640px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="hero-3d-badge">
              <Sparkles size={13} />
              پلتفرم هوشمند رزرو نوبت زیبایی
            </div>
            <h1 className="hero-3d-title">
              نوبت‌دهی آنلاین سالن‌ها و کلینیک‌های زیبایی
            </h1>
            <p className="hero-3d-subtitle">
              بهترین خدمات زیبایی را در نزدیکی خود پیدا کنید و در چند ثانیه نوبت خود را آنلاین رزرو کنید.
            </p>

            {/* 3 Bounce Cards */}
            <div className="hero-bounce-cards" style={{ width: '100%', maxWidth: '440px' }}>
              <div className="bounce-card bounce-card-1">
                <div className="bounce-card-icon">
                  <Zap size={22} />
                </div>
                <div className="bounce-card-content">
                  <div className="bounce-card-header">
                    <h4>رزرو آنی</h4>
                    <span className="card-mini-badge badge-blue">فوری</span>
                  </div>
                  <p>در چند ثانیه نوبت خود را آنلاین ثبت کنید</p>
                </div>
              </div>

              <div className="bounce-card bounce-card-2">
                <div className="bounce-card-icon icon-purple">
                  <CalendarCheck size={22} />
                </div>
                <div className="bounce-card-content">
                  <div className="bounce-card-header">
                    <h4>مدیریت نوبت</h4>
                    <span className="card-mini-badge badge-purple">هوشمند</span>
                  </div>
                  <p>تقویم هوشمند و یادآوری پیامکی</p>
                </div>
              </div>

              <div className="bounce-card bounce-card-3">
                <div className="bounce-card-icon icon-emerald">
                  <ShieldCheck size={22} />
                </div>
                <div className="bounce-card-content">
                  <div className="bounce-card-header">
                    <h4>مراکز تایید شده</h4>
                    <span className="card-mini-badge badge-emerald">تضمینی</span>
                  </div>
                  <p>کیفیت و اصالت خدمات تضمین شده</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="scroll-indicator">
          <span>اسکرول کنید</span>
          <ChevronDown size={18} />
        </div>
      </section>

      {/* ============================
          Section 2: Features + Admin CTA
          ============================ */}
      <section className="snap-section section-features">
        <RippleDotsCanvas />
        <div className="features-section-header">
          <div className="section-badge">
            <Sparkles size={14} /> مزایای پلتفرم
          </div>
          <h2 className="features-section-title">تجربه‌ای متمايز در رزرو خدمات زیبایی</h2>
          <p className="features-section-subtitle">بیوتی‌هاب سریع‌ترین، امن‌ترین و ساده‌ترین راه برای نوبت‌دهی آنلاین است</p>
        </div>

        {/* 3 Feature Cards Grid */}
        <div className="features-grid">
          <div className="feature-card feature-card-blue">
            <div className="feature-card-header-row">
              <div className="feature-icon-circle icon-blue">
                <Zap size={26} />
              </div>
              <span className="feature-card-badge">⚡ سریع</span>
            </div>
            <div className="feature-card-body">
              <h4>رزرو سریع</h4>
              <p>در کمتر از چند ثانیه بدون نیاز به تماس تلفنی نوبت بگیرید</p>
            </div>
            <div className="feature-card-footer">
              <span>رزرو فوری</span>
              <ArrowLeft size={15} />
            </div>
          </div>

          <div className="feature-card feature-card-emerald">
            <div className="feature-card-header-row">
              <div className="feature-icon-circle icon-emerald">
                <Clock size={26} />
              </div>
              <span className="feature-card-badge">⏱ ۲۴/۷</span>
            </div>
            <div className="feature-card-body">
              <h4>۲۴/۷ آنلاین</h4>
              <p>در هر ساعت از شبانه‌روز نوبت دلخواه خود را مشاهده و ثبت کنید</p>
            </div>
            <div className="feature-card-footer">
              <span>همیشه دسترس</span>
              <ArrowLeft size={15} />
            </div>
          </div>

          <div className="feature-card feature-card-purple">
            <div className="feature-card-header-row">
              <div className="feature-icon-circle icon-purple">
                <ShieldCheck size={26} />
              </div>
              <span className="feature-card-badge">⭐ ممتاز و مطمئن</span>
            </div>
            <div className="feature-card-body">
              <h4>مراکز ممتاز و معتبر</h4>
              <p>دسته‌بندی برترین سالن‌ها و کلینیک‌ها با نظرات واقعی، پرداخت امن و تضمین کیفیت خدمات</p>
            </div>
            <div className="feature-card-footer">
              <span>تضمین کیفیت و امنیت</span>
              <ArrowLeft size={15} />
            </div>
          </div>
        </div>

        {/* Admin Panel CTA */}
        <div className="admin-cta-section">
          <Link href="/login" className="admin-cta-btn">
            <LogIn size={22} />
            ورود پنل مدیریت پرسنل و کلینیک‌ها
            <ArrowLeft size={18} />
          </Link>
        </div>
      </section>

      {/* ============================
          Section 3: Search + Directory Grid + Footer (Combined)
          ============================ */}
      <section className="snap-section section-search-directory">
        <div className="search-directory-content">

          {/* Hero Banner Section with Brand Gradient & Organic Shapes */}
          <section className="saas-hero" id="search-section">
            <div className="saas-hero-bg-shapes">
              <div className="saas-hero-shape-1" />
              <div className="saas-hero-shape-2" />
            </div>

            <div className="saas-hero-content">
              <div className="saas-hero-badge">
                <Sparkles size={14} />
                بزرگترین پلتفرم رزرو آنلاین زیبایی
              </div>
              <h2 className="saas-hero-title">
                بهترین سالن‌های آرایشی و کلینیک‌ها را پیدا کنید
              </h2>
              <p className="saas-hero-subtitle">
                از بین صدها سالن معتبر انتخاب کنید و نوبت خود را آنلاین رزرو نمایید
              </p>

              {/* Central Search Box */}
              <div className="saas-search-container">
                <div className="search-field">
                  <Search className="search-icon" size={20} />
                  <input
                    type="text"
                    placeholder="نام سالن، کلینیک یا خدمات..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
                <button className="search-btn" onClick={handleSearch}>
                  جستجو
                </button>
              </div>

              {/* Quick Search Tags */}
              <div className="quick-tags-row">
                {['آرایش عروس', 'کوتاهی مو', 'ناخن ژل', 'لیزر موهای زائد', 'پوست و فیشیال', 'اسپا و ماساژ'].map((tag) => (
                  <button
                    key={tag}
                    className="quick-tag-chip"
                    onClick={() => {
                      setSearchQuery(tag);
                      setSubmittedQuery(tag);
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Location & Category Filters Bar (Moved Up) */}
              <div className="directory-filter-bar" style={{ padding: '2rem 0 0 0' }}>
                <div className="location-filters-row">
                  {/* Province Filter */}
                  <div className="location-filter-select">
                    <MapPin size={15} className="location-filter-icon" />
                    <select value={selectedProvinceId ?? ''} onChange={handleProvinceChange}>
                      <option value="">استان</option>
                      {provinces.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="location-select-chevron" />
                  </div>

                  {/* City Filter */}
                  <div className={`location-filter-select ${!selectedProvinceId ? 'disabled' : ''}`}>
                    <select value={selectedCityId ?? ''} onChange={handleCityChange} disabled={!selectedProvinceId}>
                      <option value="">شهر</option>
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="location-select-chevron" />
                  </div>

                  {/* District Filter */}
                  <div className={`location-filter-select ${!selectedCityId ? 'disabled' : ''}`}>
                    <select value={selectedDistrictId ?? ''} onChange={handleDistrictChange} disabled={!selectedCityId}>
                      <option value="">منطقه / ناحیه</option>
                      {(districtsData || []).map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="location-select-chevron" />
                  </div>

                  {/* Neighborhood Filter */}
                  <div className={`location-filter-select ${!selectedDistrictId ? 'disabled' : ''}`}>
                    <select value={selectedNeighborhoodId ?? ''} onChange={handleNeighborhoodChange} disabled={!selectedDistrictId}>
                      <option value="">محله</option>
                      {(neighborhoodsData || []).map((n) => (
                        <option key={n.id} value={n.id}>{n.name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="location-select-chevron" />
                  </div>

                  {hasActiveFilters && (
                    <button className="clear-filters-btn" onClick={clearAllFilters} title="پاک کردن فیلترها" style={{ background: '#fff' }}>
                      <X size={14} />
                      پاک کردن فیلترها
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Organic Wave Curve */}
            <div className="saas-hero-bottom-curve">
              <svg viewBox="0 0 1440 80" preserveAspectRatio="none" fill="#f8fafc">
                <path d="M0,32L80,37.3C160,43,320,53,480,48C640,43,800,21,960,16C1120,11,1280,21,1360,26.7L1440,32L1440,80L1360,80C1280,80,1120,80,960,80C320,80,160,80,0,80Z"></path>
              </svg>
            </div>
          </section>

          <section className="directory-section">
            <div className="section-title">
              <span>سالن‌ها و کلینیک‌های برگزیده</span>
              <Link href="/search" style={{ fontSize: '14px', color: 'var(--color-primary-600)' }}>مشاهده همه</Link>
            </div>

            {isLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem', color: 'var(--color-text-secondary)' }}>
                <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
              </div>
            ) : (submittedQuery || hasActiveFilters) && tenants.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 2rem', color: 'var(--color-text-secondary)' }}>
                <p style={{ fontSize: '1.1rem' }}>در حال حاضر کسب‌وکاری با این فیلترها یافت نشد.</p>
                <button
                  onClick={clearAllFilters}
                  style={{ marginTop: '1rem', color: 'var(--color-primary-600)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.95rem', fontWeight: 600 }}
                >
                  پاک کردن فیلترها
                </button>
              </div>
            ) : (
              <div className="directory-grid">
                {displayTenants.map((tenant: any) => (
                  <div key={tenant.id} className="clinic-card">
                    <div
                      className="clinic-cover"
                      style={{
                        backgroundImage: tenant.logoUrl
                          ? `url(${tenant.logoUrl})`
                          : GRADIENT_BY_TYPE[tenant.type] || 'linear-gradient(135deg, #dbeafe, #93c5fd)',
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
                          <Star size={13} fill="currentColor" />
                          <span>{tenant.rating || '۴.۹'}</span>
                        </div>
                      </div>
                      <div className="clinic-location">
                        <MapPin size={14} />
                        <span>
                          {tenant.province?.name}
                          {tenant.city?.name ? `، ${tenant.city.name}` : ''}
                          {tenant.neighborhood?.name ? `، ${tenant.neighborhood.name}` : ''}
                        </span>
                      </div>
                      <div className="clinic-tags">
                        {(tenant.tags || ['رزرو آنی', 'کیفیت تضمینی']).map((tag: string, idx: number) => (
                          <span key={idx} className="clinic-tag">{tag}</span>
                        ))}
                      </div>
                      <Link href={`/${tenant.slug}`} className="book-btn">
                        <span>رزرو نوبت</span>
                        <ArrowLeft size={16} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>


        </div>
      </section>
    </main>
  );
}
