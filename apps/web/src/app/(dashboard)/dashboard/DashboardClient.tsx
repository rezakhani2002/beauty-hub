'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { format as formatJalali } from 'date-fns-jalali';
import { Calendar, Clock, User, Phone, CheckCircle, XCircle, PlayCircle, Plus, AlertTriangle } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { AppointmentStatus, UserRole } from '@beautyhub/shared';
import WalkInModal from '@/components/dashboard/WalkInModal';
import CheckoutModal from '@/components/dashboard/CheckoutModal';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import { createPortal } from 'react-dom';

/** Convert a UTC ISO string to Tehran local time (UTC+3:30) as HH:mm */
function toTehranTime(utcIso: string): string {
  try {
    const date = new Date(utcIso);
    // Tehran is UTC+3:30 = 210 minutes
    const tehranMs = date.getTime() + 210 * 60 * 1000;
    const tehranDate = new Date(tehranMs);
    const h = tehranDate.getUTCHours().toString().padStart(2, '0');
    const m = tehranDate.getUTCMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  } catch {
    return '--:--';
  }
}

export default function DashboardClient() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalTarget(document.getElementById('topbar-portal-target'));
  }, []);
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [checkoutAppointment, setCheckoutAppointment] = useState<any>(null);

  const { data: appointmentsResponse, isLoading } = useQuery({
    queryKey: ['appointments', selectedDate],
    queryFn: async () => {
      const res = await apiClient.get('/appointments', {
        params: { date: selectedDate }
      });
      return res.data.data;
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, cancelReason }: { id: string; status: AppointmentStatus; cancelReason?: string }) => {
      const res = await apiClient.patch(`/appointments/${id}/status`, { status, cancelReason });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments', selectedDate] });
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'خطا در بهروزرسانی وضعیت', 'error');
    }
  });

  const handleStatusChange = (id: string, newStatus: AppointmentStatus, cancelReason?: string) => {
    updateStatusMutation.mutate({ id, status: newStatus, cancelReason });
  };

  const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case AppointmentStatus.PENDING: return <span className="badge" style={{ background: '#fef08a', color: '#854d0e' }}>در انتظار تایید</span>;
      case AppointmentStatus.CONFIRMED: return <span className="badge" style={{ background: '#bfdbfe', color: '#1e40af' }}>تایید شده</span>;
      case AppointmentStatus.IN_PROGRESS: return <span className="badge" style={{ background: '#e9d5ff', color: '#6b21a8' }}>در حال انجام</span>;
      case AppointmentStatus.COMPLETED: return <span className="badge badge-blue" style={{ background: '#bbf7d0', color: '#166534' }}>تکمیل شده</span>;
      case AppointmentStatus.CANCELLED: return <span className="badge badge-pink" style={{ background: '#fecdd3', color: '#9f1239' }}>لغو شده</span>;
      case AppointmentStatus.NO_SHOW: return <span className="badge" style={{ background: '#f5f5f4', color: '#57534e' }}>عدم حضور</span>;
      case AppointmentStatus.CANCEL_REQUESTED: return (
        <span className="badge" style={{ background: '#ffedd5', color: '#c2410c', display: 'flex', alignItems: 'center', gap: '4px', width: 'fit-content' }}>
          <AlertTriangle size={12} />
          درخواست لغو
        </span>
      );
      default: return <span className="badge">{status}</span>;
    }
  };

  const appointments = (appointmentsResponse?.items || []).filter((apt: any) => {
    // Hide cancelled appointments from the list
    if (apt.status === AppointmentStatus.CANCELLED) return false;

    // If user is a specialist, ONLY show their own appointments
    if (user?.role === UserRole.SPECIALIST) {
      return Boolean(
        user?.specialistProfile?.id &&
        (apt.specialistId === user.specialistProfile.id || apt?.specialist?.id === user.specialistProfile.id)
      );
    }

    // Owner and Receptionist can see all (including CANCEL_REQUESTED)
    return true;
  });

  // Count pending cancel requests for badge display
  const cancelRequestCount = appointments.filter((apt: any) => apt.status === AppointmentStatus.CANCEL_REQUESTED).length;

  return (
    <div>
      {/* Cancel Request Alert Banner */}
      {cancelRequestCount > 0 && (user?.role === UserRole.OWNER || user?.role === UserRole.RECEPTIONIST) && (
        <div style={{
          background: 'linear-gradient(135deg, #fff7ed, #ffedd5)',
          border: '1.5px solid #f97316',
          borderRadius: '12px',
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          color: '#c2410c',
        }}>
          <AlertTriangle size={20} style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 600 }}>
            {cancelRequestCount} درخواست لغو نوبت از طرف مشتری در انتظار بررسی شماست.
          </span>
        </div>
      )}
      <div className="dashboard-header">
        <h1 className="dashboard-title">برنامه روزانه</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          {portalTarget && createPortal(
            <DatePicker
              calendar={persian}
              locale={persian_fa}
              value={new DateObject({ date: selectedDate, format: 'YYYY-MM-DD', calendar: gregorian })}
              onChange={(date: any) => {
                if (date) {
                  try {
                    const dObj = new DateObject(date);
                    if (dObj.isValid) {
                      let gregorianDate = dObj.convert(gregorian, undefined).format('YYYY-MM-DD');
                      if (gregorianDate && gregorianDate !== 'Invalid Date') {
                        // Convert Persian digits to English digits
                        gregorianDate = gregorianDate.replace(/[۰-۹]/g, (d: string) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString());
                        gregorianDate = gregorianDate.replace(/[٠-٩]/g, (d: string) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString());
                        setSelectedDate(gregorianDate);
                      }
                    }
                  } catch(e) {}
                }
              }}
              inputClass="input-field"
              containerStyle={{ width: '160px' }}
              calendarPosition="bottom-right"
            />,
            portalTarget
          )}
          {user?.role === UserRole.RECEPTIONIST && (
            <button className="btn btn-primary" onClick={() => setIsWalkInModalOpen(true)}>
              <Plus size={18} />
              ثبت نوبت حضوری (Walk-in)
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)' }}>
          <h3>نوبت‌های {(() => {
            try {
              const d = new Date(selectedDate);
              if (!isNaN(d.getTime())) {
                return formatJalali(d, 'EEEE d MMMM yyyy');
              }
            } catch (e) {}
            return selectedDate;
          })()}</h3>
        </div>

        {isLoading ? (
          <div className="loading-spinner">در حال بارگذاری...</div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <Calendar size={48} className="empty-icon" />
            <p>در این تاریخ نوبتی ثبت نشده است.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'rgba(0,0,0,0.02)' }}>
                  <th style={{ padding: '1rem' }}>زمان</th>
                  <th style={{ padding: '1rem' }}>مشتری</th>
                  <th style={{ padding: '1rem' }}>متخصص</th>
                  <th style={{ padding: '1rem' }}>خدمات</th>
                  <th style={{ padding: '1rem' }}>وضعیت</th>
                  <th style={{ padding: '1rem' }}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((apt: any) => {
                  const time = apt?.startTime ? toTehranTime(apt.startTime) : '00:00';
                  return (
                    <tr key={apt?.id || Math.random()} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '1rem', fontWeight: 'bold' }} dir="ltr">{time}</td>
                      <td style={{ padding: '1rem' }}>
                        <div>{apt?.client?.firstName || ''} {apt?.client?.lastName || 'مشتری بدون نام'}</div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }} dir="ltr">{apt?.client?.phone || ''}</div>
                        {apt?.isWalkIn && <span className="badge badge-blue" style={{ fontSize: '0.7rem' }}>حضوری</span>}
                      </td>
                      <td style={{ padding: '1rem' }}>{apt?.specialist?.user?.firstName || ''} {apt?.specialist?.user?.lastName || 'متخصص'}</td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {apt?.services?.map?.((s: any) => (
                            <span key={s?.id || Math.random()} style={{ fontSize: '0.9rem' }}>
                              {s?.service?.globalService?.name || s?.service?.name || 'خدمت نامشخص'}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td style={{ padding: '1rem' }}>{getStatusBadge(apt?.status)}</td>
                      <td style={{ padding: '1rem' }}>
                        {(() => {
                          const isAssignedToMe = Boolean(
                            user?.specialistProfile?.id && 
                            (apt?.specialistId === user.specialistProfile.id || apt?.specialist?.id === user.specialistProfile.id)
                          );
                          const canManage = Boolean(
                            user?.role === 'OWNER' || 
                            user?.role === 'RECEPTIONIST' || 
                            (user?.role === 'SPECIALIST' && isAssignedToMe)
                          );
                          
                          if (!canManage) {
                            return <span style={{ color: 'var(--color-text-tertiary)', fontSize: '0.85rem' }}>عدم دسترسی (شما دسترسی ندارید)</span>;
                          }

                          return (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {/* CANCEL_REQUESTED: approve or reject the cancellation */}
                              {apt?.status === AppointmentStatus.CANCEL_REQUESTED && (
                                <>
                                  <button
                                    className="btn btn-outline"
                                    style={{ padding: '4px 10px', fontSize: '0.82rem', color: '#16a34a', borderColor: '#16a34a' }}
                                    onClick={() => handleStatusChange(apt.id, AppointmentStatus.CANCELLED, 'درخواست مشتری تایید شد')}
                                  >
                                    تایید لغو
                                  </button>
                                  <button
                                    className="btn btn-outline"
                                    style={{ padding: '4px 10px', fontSize: '0.82rem', color: '#2563eb', borderColor: '#2563eb' }}
                                    onClick={() => handleStatusChange(apt.id, AppointmentStatus.CONFIRMED)}
                                  >
                                    رد درخواست لغو
                                  </button>
                                </>
                              )}
                              {apt?.status === AppointmentStatus.PENDING && (
                                <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.85rem' }} onClick={() => handleStatusChange(apt.id, AppointmentStatus.CONFIRMED)}>
                                  تایید
                                </button>
                              )}
                              {apt?.status === AppointmentStatus.CONFIRMED && (
                                <button className="btn btn-primary" style={{ padding: '4px 8px', fontSize: '0.85rem' }} onClick={() => handleStatusChange(apt.id, AppointmentStatus.IN_PROGRESS)}>
                                  شروع کار
                                </button>
                              )}
                              {apt.status === AppointmentStatus.IN_PROGRESS && (
                                <button className="btn btn-primary" style={{ padding: '4px 8px', fontSize: '0.85rem', background: '#16a34a' }} onClick={() => setCheckoutAppointment(apt)}>
                                  پایان و پرداخت
                                </button>
                              )}
                              {(apt.status === AppointmentStatus.PENDING || apt.status === AppointmentStatus.CONFIRMED) && (
                                <button className="btn btn-outline" style={{ padding: '4px 8px', fontSize: '0.85rem', color: 'red', borderColor: 'red' }} onClick={() => {
                                  handleStatusChange(apt.id, AppointmentStatus.CANCELLED);
                                }}>
                                  لغو
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <WalkInModal 
        isOpen={isWalkInModalOpen} 
        onClose={() => setIsWalkInModalOpen(false)} 
        selectedDate={selectedDate} 
      />

      <CheckoutModal 
        isOpen={!!checkoutAppointment} 
        onClose={() => setCheckoutAppointment(null)} 
        appointment={checkoutAppointment} 
      />
    </div>
  );
}
