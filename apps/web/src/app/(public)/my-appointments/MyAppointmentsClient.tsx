'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { format as formatJalali } from 'date-fns-jalali';
import {
  Calendar,
  Clock,
  User,
  Scissors,
  MapPin,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  Sparkles,
  CalendarX,
  RefreshCw,
} from 'lucide-react';
import { AppointmentStatus } from '@beautyhub/shared';
import { useToast } from '@/contexts/ToastContext';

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

function toTehranDate(isoString: string): string {
  try {
    const date = new Date(isoString);
    // Tehran is UTC+3:30 = 210 minutes
    const tehranMs = date.getTime() + 210 * 60 * 1000;
    // We treat the tehranMs as UTC so getUTCFullYear etc match the Tehran time.
    // However, date-fns-jalali format works on local time. 
    // Wait, date-fns operates on local time. If we shift the time by 210 mins, it's relative to UTC.
    // A better approach is to shift the date by (210 + user_local_offset) minutes
    const localOffsetMs = date.getTimezoneOffset() * 60 * 1000;
    const adjustedDate = new Date(tehranMs + localOffsetMs);
    return formatJalali(adjustedDate, 'EEEE d MMMM yyyy');
  } catch {
    return isoString;
  }
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  PENDING:          { label: 'در انتظار تایید',      color: '#92400e', bg: '#fef3c7', icon: <AlertCircle size={14} /> },
  CONFIRMED:        { label: 'تایید شده',            color: '#1e40af', bg: '#dbeafe', icon: <CheckCircle2 size={14} /> },
  IN_PROGRESS:      { label: 'در حال انجام',        color: '#6b21a8', bg: '#f3e8ff', icon: <RefreshCw size={14} /> },
  COMPLETED:        { label: 'تکمیل شده',           color: '#166534', bg: '#dcfce7', icon: <CheckCircle2 size={14} /> },
  CANCELLED:        { label: 'لغو شده',             color: '#9f1239', bg: '#ffe4e6', icon: <XCircle size={14} /> },
  NO_SHOW:          { label: 'عدم حضور',            color: '#57534e', bg: '#f5f5f4', icon: <XCircle size={14} /> },
  CANCEL_REQUESTED: { label: 'درخواست لغو ارسال شد', color: '#b45309', bg: '#fff7ed', icon: <AlertCircle size={14} /> },
};

// Statuses where the client can still request cancellation
const CAN_REQUEST_CANCEL = [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED];

export default function MyAppointmentsClient() {
  const { user, isLoading: isAuthLoading, logout } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['my-appointments'],
    queryFn: async () => {
      const res = await apiClient.get('/appointments/my', { params: { limit: 50 } });
      return res.data.data;
    },
    enabled: !!user,
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      // Hits the new client-only endpoint; sets status to CANCEL_REQUESTED
      await apiClient.post(`/appointments/${id}/cancel-request`, {
        reason: 'درخواست لغو توسط مشتری',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
      setCancellingId(null);
    },
    onError: () => {
      showToast('خطا در ارسال درخواست لغو. لطفاً دوباره تلاش کنید.', 'error');
      setCancellingId(null);
    },
  });

  const handleCancel = (id: string) => {
    if (window.confirm('آیا از ارسال درخواست لغو این نوبت اطمینان دارید؟ پس از تایید پرسنل سالن، نوبت لغو خواهد شد.')) {
      setCancellingId(id);
      cancelMutation.mutate(id);
    }
  };

  // Not logged in
  if (!isAuthLoading && !user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', padding: '2rem', textAlign: 'center' }}>
        <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(233,30,140,0.12), rgba(240,98,146,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <User size={36} style={{ color: 'var(--color-primary-500)' }} />
        </div>
        <h2 style={{ margin: 0, color: 'var(--color-neutral-900)', fontSize: '1.4rem' }}>ابتدا وارد شوید</h2>
        <p style={{ margin: 0, color: 'var(--color-text-secondary)', maxWidth: 340 }}>
          برای مشاهده نوبت‌های خود باید ابتدا با شماره موبایلتان وارد شوید.
        </p>
        <Link href="/login" className="search-btn" style={{ padding: '10px 28px', textDecoration: 'none', display: 'inline-block' }}>
          ورود به حساب
        </Link>
      </div>
    );
  }

  const appointments = data?.items || [];
  const upcoming = appointments.filter((a: any) =>
    ['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'CANCEL_REQUESTED'].includes(a.status)
  );
  const past = appointments.filter((a: any) =>
    ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status)
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)' }}>

      {/* Navbar */}
      <nav style={{
        background: 'white',
        borderBottom: '1px solid var(--color-border)',
        padding: '0.9rem 2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
          <Sparkles size={20} style={{ color: 'var(--color-primary-500)' }} />
          <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-primary-600)' }}>بیوتی‌هاب</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <Link href="/" style={{ fontSize: '0.9rem', color: 'var(--color-primary-600)', textDecoration: 'none', fontWeight: 500 }}>
            لیست سالن‌ها
          </Link>
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', paddingRight: '1rem', borderRight: '1px solid var(--color-border)' }}>
                {user.firstName || user.phone}
              </span>
              <button 
                onClick={() => {
                  logout();
                  router.push('/');
                }}
                style={{ 
                  background: 'none', border: 'none', color: 'var(--color-danger-500)', 
                  cursor: 'pointer', fontSize: '0.9rem', fontWeight: 500 
                }}
              >
                خروج
              </button>
            </div>
          )}
        </div>
      </nav>

      <div style={{ maxWidth: 720, margin: '2.5rem auto', padding: '0 1rem' }}>

        {/* Page Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ margin: '0 0 6px 0', fontSize: '1.6rem', fontWeight: 700, color: 'var(--color-neutral-900)' }}>
            نوبت‌های من
          </h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>
            مدیریت و پیگیری کلیه نوبت‌های آنلاین شما
          </p>
        </div>

        {isLoading || isAuthLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '5rem', color: 'var(--color-text-secondary)', gap: '0.75rem' }}>
            <Loader2 size={28} style={{ animation: 'spin 1s linear infinite' }} />
            <span>در حال بارگذاری نوبت‌ها...</span>
          </div>
        ) : appointments.length === 0 ? (
          /* Empty State */
          <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'white', borderRadius: 'var(--radius-2xl)', border: '1px dashed var(--color-border)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'linear-gradient(135deg, #fdf2f8, #fce7f3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CalendarX size={32} style={{ color: 'var(--color-primary-400)' }} />
            </div>
            <h3 style={{ margin: 0, color: 'var(--color-neutral-800)', fontSize: '1.1rem' }}>هنوز نوبتی ندارید</h3>
            <p style={{ margin: 0, color: 'var(--color-text-secondary)', maxWidth: 320, lineHeight: 1.7 }}>
              از سالن‌ها و کلینیک‌های زیبایی برگزیده بیوتی‌هاب نوبت بگیرید.
            </p>
            <Link href="/" className="search-btn" style={{ padding: '10px 24px', textDecoration: 'none', display: 'inline-block', marginTop: '0.5rem' }}>
              جستجوی سالن‌ها
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

            {/* Upcoming Appointments */}
            {upcoming.length > 0 && (
              <section>
                <h2 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600, color: 'var(--color-neutral-700)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={17} style={{ color: 'var(--color-primary-500)' }} />
                  نوبت‌های پیش رو ({upcoming.length})
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {upcoming.map((appt: any) => (
                    <AppointmentCard
                      key={appt.id}
                      appt={appt}
                      onCancel={handleCancel}
                      isCancelling={cancellingId === appt.id}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Past Appointments */}
            {past.length > 0 && (
              <section>
                <h2 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 600, color: 'var(--color-neutral-700)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={17} style={{ color: 'var(--color-neutral-400)' }} />
                  تاریخچه ({past.length})
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {past.map((appt: any) => (
                    <AppointmentCard
                      key={appt.id}
                      appt={appt}
                      onCancel={handleCancel}
                      isCancelling={cancellingId === appt.id}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AppointmentCard({ appt, onCancel, isCancelling }: {
  appt: any;
  onCancel: (id: string) => void;
  isCancelling: boolean;
}) {
  const statusCfg = STATUS_CONFIG[appt.status] || STATUS_CONFIG.PENDING;
  const canRequestCancel = CAN_REQUEST_CANCEL.includes(appt.status);
  const serviceNames = appt.services?.map((s: any) => s.service?.globalService?.name).filter(Boolean).join('، ') || '—';
  const specialistName = appt.specialist?.user ? `${appt.specialist.user.firstName} ${appt.specialist.user.lastName}` : '—';

  return (
    <div style={{
      background: 'white',
      borderRadius: 'var(--radius-xl)',
      border: '1px solid var(--color-border)',
      padding: '1.4rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      transition: 'box-shadow 0.2s ease',
    }}>
      {/* Top row: salon + status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
        <div>
          <Link
            href={`/${appt.tenant?.slug}`}
            style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-neutral-900)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {appt.tenant?.name || '—'}
            <ChevronLeft size={16} style={{ color: 'var(--color-primary-500)' }} />
          </Link>
          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: '2px', display: 'block' }}>
            {appt.tenant?.type === 'SALON' ? 'سالن زیبایی' : 'کلینیک زیبایی'}
          </span>
        </div>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '5px 12px',
          borderRadius: '100px',
          fontSize: '0.78rem',
          fontWeight: 600,
          background: statusCfg.bg,
          color: statusCfg.color,
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}>
          {statusCfg.icon}
          {statusCfg.label}
        </span>
      </div>

      {/* Details grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
        <DetailRow icon={<Calendar size={15} />} label="تاریخ" value={toTehranDate(appt.startTime)} />
        <DetailRow icon={<Clock size={15} />} label="ساعت" value={toTehranTime(appt.startTime)} />
        <DetailRow icon={<Scissors size={15} />} label="خدمات" value={serviceNames} />
        <DetailRow icon={<User size={15} />} label="متخصص" value={specialistName} />
      </div>

      {/* Actions */}
      {canRequestCancel && (
        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.9rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={() => onCancel(appt.id)}
            disabled={isCancelling}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 16px',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid #fca5a5',
              background: '#fff5f5',
              color: '#dc2626',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
          >
            {isCancelling ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <XCircle size={14} />}
            {isCancelling ? 'در حال ارسال درخواست...' : 'درخواست لغو نوبت'}
          </button>
        </div>
      )}
    </div>
  );
}

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', fontSize: '0.88rem' }}>
      <span style={{ color: 'var(--color-primary-500)', marginTop: '2px', flexShrink: 0 }}>{icon}</span>
      <div>
        <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.78rem', display: 'block' }}>{label}</span>
        <span style={{ color: 'var(--color-neutral-900)', fontWeight: 500, lineHeight: 1.3 }}>{value}</span>
      </div>
    </div>
  );
}
