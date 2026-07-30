'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { ChevronRight, ChevronLeft, Calendar, Clock, CheckCircle2, AlertCircle, User } from 'lucide-react';
import { format } from 'date-fns';
import { format as formatJalali } from 'date-fns-jalali';
import Link from 'next/link';

type Step = 1 | 2 | 3 | 4 | 5;

/** Convert a UTC ISO string to Tehran local time string HH:mm */
function toTehranTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    // Tehran is UTC+3:30 = 210 minutes
    const tehranMs = date.getTime() + 210 * 60 * 1000;
    const tehranDate = new Date(tehranMs);
    const h = tehranDate.getUTCHours().toString().padStart(2, '0');
    const m = tehranDate.getUTCMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  } catch {
    return isoString;
  }
}

export default function BookingWizardClient({ tenantSlug }: { tenantSlug: string }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [step, setStep] = useState<Step>(1);

  // Booking State — persist to sessionStorage so login redirect doesn't lose it
  const [selectedServices, setSelectedServices] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try { return JSON.parse(sessionStorage.getItem(`bwiz_services_${tenantSlug}`) || '[]'); } catch { return []; }
    }
    return [];
  });
  const [selectedSpecialist, setSelectedSpecialist] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem(`bwiz_specialist_${tenantSlug}`) || '';
    }
    return '';
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem(`bwiz_date_${tenantSlug}`) || format(new Date(), 'yyyy-MM-dd');
    }
    return format(new Date(), 'yyyy-MM-dd');
  });
  // selectedTime is also persisted so a login redirect doesn't lose the chosen slot
  const [selectedTime, setSelectedTime] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem(`bwiz_time_${tenantSlug}`) || '';
    }
    return '';
  });

  // Persist to sessionStorage whenever state changes
  useEffect(() => {
    sessionStorage.setItem(`bwiz_services_${tenantSlug}`, JSON.stringify(selectedServices));
  }, [selectedServices, tenantSlug]);
  useEffect(() => {
    sessionStorage.setItem(`bwiz_specialist_${tenantSlug}`, selectedSpecialist);
  }, [selectedSpecialist, tenantSlug]);
  useEffect(() => {
    sessionStorage.setItem(`bwiz_date_${tenantSlug}`, selectedDate);
  }, [selectedDate, tenantSlug]);
  useEffect(() => {
    sessionStorage.setItem(`bwiz_time_${tenantSlug}`, selectedTime);
  }, [selectedTime, tenantSlug]);

  // After login redirect back, restore the furthest step the user had reached
  useEffect(() => {
    if (user && selectedServices.length > 0 && step === 1) {
      if (selectedSpecialist && selectedTime) {
        setStep(4); // All selections done — jump straight to confirmation
      } else if (selectedSpecialist) {
        setStep(3); // Have specialist, still need time
      } else {
        setStep(2); // Need to pick specialist
      }
    }
  }, [user]);


  // Fetch Tenant Info
  const { data: tenant } = useQuery({
    queryKey: ['tenant', tenantSlug],
    queryFn: async () => {
      const res = await apiClient.get(`/tenants/${tenantSlug}`);
      return res.data.data;
    },
  });

  // Fetch Services (public catalog)
  const { data: categories, isLoading: isLoadingServices } = useQuery({
    queryKey: ['tenant-catalog', tenant?.id],
    queryFn: async () => {
      const res = await apiClient.get(`/catalog/public/${tenant?.id}`);
      return res.data.data;
    },
    enabled: !!tenant?.id,
  });

  // Fetch Specialists (public endpoint)
  const { data: specialists, isLoading: isLoadingSpecialists } = useQuery({
    queryKey: ['specialists-public', tenant?.id, selectedServices],
    queryFn: async () => {
      const res = await apiClient.get('/specialists/public', {
        params: {
          tenantId: tenant?.id,
          ...(selectedServices.length > 0 ? { serviceIds: selectedServices.join(',') } : {}),
        },
      });
      return res.data.data;
    },
    enabled: !!tenant?.id && step >= 2,
  });

  // Fetch Availability
  const { data: availability, isLoading: isLoadingAvailability } = useQuery({
    queryKey: ['specialist-availability', selectedSpecialist, selectedDate, selectedServices],
    queryFn: async () => {
      const spec = specialists?.find((s: any) => s.id === selectedSpecialist);
      const totalDuration = selectedServices.reduce((acc, id) => {
        const spSvc = spec?.specialistServices?.find((ss: any) => ss.serviceId === id);
        return acc + (spSvc?.durationMinutes || 30);
      }, 0);

      const res = await apiClient.get(`/specialists/${selectedSpecialist}/availability`, {
        params: {
          tenantId: tenant?.id,
          date: selectedDate,
          duration: totalDuration || 30,
        },
      });
      return res.data.data;
    },
    enabled: !!selectedSpecialist && !!selectedDate && !!tenant?.id && step >= 3,
  });

  // Booking Mutation
  const bookMutation = useMutation({
    mutationFn: async () => {
      // selectedTime is now the exact ISO string from the API
      const res = await apiClient.post('/appointments', {
        specialistId: selectedSpecialist,
        serviceIds: selectedServices,
        startTime: selectedTime,
      }, {
        params: { tenantId: tenant?.id },
      });
      return res.data;
    },
    onSuccess: () => {
      // Clear session storage
      sessionStorage.removeItem(`bwiz_services_${tenantSlug}`);
      sessionStorage.removeItem(`bwiz_specialist_${tenantSlug}`);
      sessionStorage.removeItem(`bwiz_date_${tenantSlug}`);
      setStep(5);
    },
  });

  const toggleService = (id: string) => {
    const service = categories?.flatMap((c: any) => c.services).find((s: any) => s.id === id);
    if (!service) return;

    setSelectedServices(prev => {
      if (prev.includes(id)) return prev.filter(s => s !== id);
      if (prev.length === 0) return [id];

      // Nail exception: both nail services can be selected together
      const NAIL_NAMES = ['ترمیم و یا کاشت ناخن دست', 'ترمیم و یا کاشت ناخن پا'];
      const isNail = NAIL_NAMES.includes(service.name);
      if (isNail) {
        const selectedServiceObjects = prev.map(pid =>
          categories?.flatMap((c: any) => c.services).find((s: any) => s.id === pid)
        );
        const allNail = selectedServiceObjects.every((s: any) => NAIL_NAMES.includes(s?.name));
        if (allNail && prev.length < 2) return [...prev, id];
      }

      return [id]; // Replace for all other services
    });
  };

  const handleNext = () => {
    if (step === 3 && !user) {
      // Save current step progress to sessionStorage before redirecting
      window.location.href = `/login?redirect=/${tenantSlug}/book`;
      return;
    }
    if (step === 4) {
      bookMutation.mutate();
      return;
    }
    setStep((s) => (s + 1) as Step);
  };

  const handleBack = () => setStep((s) => Math.max(1, s - 1) as Step);

  // --- RENDERERS ---

  const renderStep1 = () => (
    <div className="wizard-step">
      <h2>۱. انتخاب خدمات</h2>
      {isLoadingServices ? (
        <div className="loading-spinner">در حال بارگذاری...</div>
      ) : !categories || categories.length === 0 ? (
        <div className="error-message">این سالن هنوز خدمتی ثبت نکرده است.</div>
      ) : (
        <div className="services-selection">
          {categories.map((category: any) => (
            <div key={category.id} className="category-section">
              <h3>{category.name}</h3>
              <div className="selectable-grid">
                {category.services?.map((service: any) => {
                  const isSelected = selectedServices.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      className={`selectable-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleService(service.id)}
                    >
                      <div className="card-content">
                        <span className="name">{service.name}</span>
                        {service.description && (
                          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                            {service.description}
                          </span>
                        )}

                      </div>
                      {isSelected && <CheckCircle2 className="check-icon" size={20} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="wizard-step">
      <h2>۲. انتخاب متخصص</h2>
      {isLoadingSpecialists ? (
        <div className="loading-spinner">در حال بارگذاری...</div>
      ) : !specialists || specialists.length === 0 ? (
        <div className="error-message">متخصصی برای این خدمت یافت نشد.</div>
      ) : (
        <div className="selectable-grid">
          {specialists.map((spec: any) => {
            const isSelected = selectedSpecialist === spec.id;
            return (
              <button
                key={spec.id}
                className={`selectable-card ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedSpecialist(spec.id)}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(135deg, #fce7f3, #fbcfe8)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <User size={24} color="var(--color-primary-600)" />
                </div>
                <div className="card-content">
                  <span className="name">{spec.user?.firstName} {spec.user?.lastName}</span>
                  {spec.bio && <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>{spec.bio}</span>}
                </div>
                {isSelected && <CheckCircle2 className="check-icon" size={20} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderStep3 = () => {
    const today = new Date();
    // Show next 14 days
    const dates = Array.from({ length: 14 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return d;
    });

    return (
      <div className="wizard-step">
        <h2>۳. انتخاب زمان</h2>

        {!user && (
          <div style={{
            background: '#fef9c3', border: '1px solid #fde047', borderRadius: 'var(--radius-md)',
            padding: '0.75rem 1rem', marginBottom: '1.5rem', fontSize: '0.9rem', color: '#854d0e'
          }}>
            برای ادامه و ثبت نوبت باید وارد حساب کاربری شوید.
            <Link href={`/login?redirect=/${tenantSlug}/book`} style={{ color: 'var(--color-primary-600)', marginRight: '0.5rem', fontWeight: 600 }}>
              ورود / ثبت‌نام
            </Link>
          </div>
        )}

        <div className="date-selector">
          <h3><Calendar size={18} /> انتخاب روز</h3>
          <div className="dates-scroll">
            {dates.map(date => {
              const dateStr = format(date, 'yyyy-MM-dd');
              const isSelected = selectedDate === dateStr;
              return (
                <button
                  key={dateStr}
                  className={`date-chip ${isSelected ? 'selected' : ''}`}
                  onClick={() => { setSelectedDate(dateStr); setSelectedTime(''); }}
                >
                  <span className="day-name">{formatJalali(date, 'EEEE')}</span>
                  <span className="day-number">{formatJalali(date, 'd')}</span>
                  <span className="month-name">{formatJalali(date, 'MMMM')}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="time-selector">
          <h3><Clock size={18} /> انتخاب ساعت</h3>
          {isLoadingAvailability ? (
            <div className="loading-spinner">در حال بررسی زمان‌های خالی...</div>
          ) : !availability || availability.length === 0 ? (
            <div className="error-message">در این روز زمان خالی وجود ندارد.</div>
          ) : (
            <div className="times-grid">
              {availability.map((slot: any, idx: number) => {
                if (!slot.isAvailable) return null;
                const timeStr = toTehranTime(slot.startTime);
                // Store the raw ISO string, but display the local time
                const isSelected = selectedTime === slot.startTime;
                return (
                  <button
                    key={idx}
                    className={`time-chip ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedTime(slot.startTime)}
                  >
                    {timeStr}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderStep4 = () => {
    const spec = specialists?.find((s: any) => s.id === selectedSpecialist);
    const total = selectedServices.reduce((acc, id) => {
      const spSvc = spec?.specialistServices?.find((ss: any) => ss.serviceId === id);
      return acc + Number(spSvc?.price || 0);
    }, 0);

    return (
      <div className="wizard-step confirm-step">
        <h2>۴. تایید نهایی</h2>
        <div className="summary-card card">
          <h3>خلاصه رزرو</h3>
          <ul className="summary-list">
            <li>
              <span>تعداد خدمات:</span>
              <span>{selectedServices.length} خدمت</span>
            </li>
            <li>
              <span>متخصص:</span>
              <span>{spec?.user?.firstName} {spec?.user?.lastName}</span>
            </li>
            <li>
              <span>تاریخ:</span>
              <span dir="rtl">{selectedDate ? formatJalali(new Date(selectedDate), 'EEEE d MMMM yyyy') : '—'}</span>
            </li>
            <li>
              <span>ساعت:</span>
              <span style={{ fontWeight: 600 }}>{selectedTime ? toTehranTime(selectedTime) : '—'}</span>
            </li>
            <li>
              <span>سالن/کلینیک:</span>
              <span>{tenant?.name}</span>
            </li>

          </ul>

          {bookMutation.isError && (
            <div className="error-banner">
              <AlertCircle size={20} />
              {(bookMutation.error as any)?.response?.data?.message || 'خطا در ثبت نوبت. لطفاً دوباره تلاش کنید یا زمان دیگری را انتخاب کنید.'}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderStep5 = () => (
    <div className="wizard-step success-step">
      <CheckCircle2 size={64} className="success-icon" />
      <h2>نوبت شما با موفقیت ثبت شد!</h2>
      <p>درخواست شما ثبت شد و پس از تایید توسط پذیرش، پیامک تایید برای شما ارسال خواهد شد.</p>
      <div className="success-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
        <Link href="/my-appointments" className="search-btn" style={{ padding: '10px 24px', textDecoration: 'none', display: 'inline-block' }}>
          مشاهده نوبت‌های من
        </Link>
        <Link href={`/${tenantSlug}`} style={{ padding: '8px 16px', textDecoration: 'none', display: 'inline-block', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          بازگشت به پروفایل سالن
        </Link>
      </div>
    </div>
  );

  const canProceed = () => {
    if (step === 1) return selectedServices.length > 0;
    if (step === 2) return !!selectedSpecialist;
    if (step === 3) return !!selectedDate && !!selectedTime;
    if (step === 4) return true;
    return false;
  };

  if (isAuthLoading) {
    return <div style={{ padding: '4rem', textAlign: 'center' }}>در حال بارگذاری...</div>;
  }

  return (
    <div>
      {/* Navbar */}
      <nav style={{
        background: 'white', borderBottom: '1px solid var(--color-border)',
        padding: '0.75rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <Link href={`/${tenantSlug}`} style={{ fontWeight: 'bold', color: 'var(--color-primary-600)', fontSize: '1rem', textDecoration: 'none' }}>
          ← بازگشت به {tenant?.name || 'سالن'}
        </Link>
        {user && (
          <span style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            خوش آمدید، {user.firstName || user.phone}
          </span>
        )}
      </nav>

      <div className="booking-wizard-container" style={{ maxWidth: '800px', margin: '2rem auto', padding: '0 1rem' }}>
        {step < 5 && (
          <div className="wizard-header">
            <button className="btn-icon" onClick={handleBack} disabled={step === 1}>
              <ChevronRight size={24} />
            </button>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${(step / 4) * 100}%` }}></div>
            </div>
            <span className="step-indicator">مرحله {step} از ۴</span>
          </div>
        )}

        <div className="wizard-content">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
          {step === 5 && renderStep5()}
        </div>

        {step < 5 && (
          <div className="wizard-footer">
            <button
              className="btn btn-primary btn-large w-full next-btn"
              onClick={handleNext}
              disabled={!canProceed() || bookMutation.isPending}
            >
              {bookMutation.isPending ? 'در حال ثبت...' : step === 4 ? 'ثبت نهایی نوبت' : 'مرحله بعد'}
              {step < 4 && <ChevronLeft size={20} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
