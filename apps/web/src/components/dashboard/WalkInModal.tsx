'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api-client';
import { X, Calendar as CalendarIcon, Clock, User, Phone } from 'lucide-react';
import { format } from 'date-fns';
import { format as formatJalali } from 'date-fns-jalali';
import '@/styles/pages/booking-wizard.css';
import { useToast } from '@/contexts/ToastContext';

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

interface WalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
}

export default function WalkInModal({ isOpen, onClose, selectedDate }: WalkInModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    phone: '',
    firstName: '',
    lastName: '',
    specialistId: '',
    serviceIds: [] as string[],
    date: new Date(selectedDate) < new Date(new Date().setHours(0,0,0,0)) 
            ? format(new Date(), 'yyyy-MM-dd') 
            : selectedDate,
    startTime: '',
  });

  // Fetch Specialists
  const { data: specialistsResponse } = useQuery({
    queryKey: ['specialists'],
    queryFn: async () => {
      const res = await apiClient.get('/specialists');
      return res.data.data || [];
    },
    enabled: isOpen,
  });

  // Fetch Services
  const { data: servicesResponse } = useQuery({
    queryKey: ['services'],
    queryFn: async () => {
      const res = await apiClient.get('/catalog/services');
      return res.data.data || [];
    },
    enabled: isOpen,
  });

  // Fetch Availability
  const { data: availabilityResponse, isFetching: checkingAvailability } = useQuery({
    queryKey: ['availability', formData.specialistId, formData.date, formData.serviceIds],
    queryFn: async () => {
      // Calculate total duration
      const totalDuration = formData.serviceIds.reduce((sum, serviceId) => {
        const spec = specialistsResponse?.find((s: any) => s.id === formData.specialistId);
        const spSvc = spec?.specialistServices?.find((ss: any) => ss.serviceId === serviceId);
        return sum + (spSvc?.durationMinutes || 30);
      }, 0);

      const res = await apiClient.get(`/specialists/${formData.specialistId}/availability`, {
        params: { 
          date: formData.date, 
          duration: totalDuration || 30,
          tenantId: user?.tenantId 
        },
        headers: { 'x-tenant-id': user?.tenantId }
      });
      return res.data.data; 
    },
    enabled: isOpen && !!formData.specialistId && !!formData.date && formData.serviceIds.length > 0 && !!user?.tenantId,
  });

  const createAppointmentMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        specialistId: formData.specialistId,
        serviceIds: formData.serviceIds,
        startTime: formData.startTime,
        walkInClient: {
          phone: formData.phone,
          firstName: formData.firstName,
          lastName: formData.lastName,
        }
      };
      const res = await apiClient.post('/appointments/walk-in', payload);
      return res.data;
    },
    onSuccess: () => {
      // Invalidate ALL appointment queries regardless of date filter
      queryClient.invalidateQueries({ queryKey: ['appointments'], exact: false });
      onClose();
      // Reset form
      setStep(1);
      setFormData({
        phone: '', firstName: '', lastName: '',
        specialistId: '', serviceIds: [], date: selectedDate, startTime: ''
      });
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || 'خطا در ثبت نوبت';
      showToast(msg, 'error');
    }
  });

  if (!isOpen) return null;

  const toggleService = (id: string) => {
    setFormData(prev => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(id) 
        ? prev.serviceIds.filter(s => s !== id)
        : [...prev.serviceIds, id]
    }));
  };

  const isStep1Valid = formData.phone.length >= 10 && formData.firstName && formData.lastName;
  const isStep2Valid = formData.specialistId && formData.serviceIds.length > 0;
  const isStep3Valid = formData.date && formData.startTime.length > 0;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3>ثبت نوبت حضوری (Walk-in)</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h4>مرحله ۱: اطلاعات مشتری</h4>
            <div className="form-group">
              <label>شماره موبایل</label>
              <input 
                type="text" 
                className="input-field" 
                dir="ltr"
                placeholder="0912..."
                value={formData.phone}
                onChange={e => setFormData({...formData, phone: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label>نام</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.firstName}
                onChange={e => setFormData({...formData, firstName: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label>نام خانوادگی</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.lastName}
                onChange={e => setFormData({...formData, lastName: e.target.value})}
              />
            </div>
            <button 
              className="btn btn-primary" 
              style={{ marginTop: '1rem' }}
              disabled={!isStep1Valid}
              onClick={() => setStep(2)}
            >
              مرحله بعد
            </button>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <h4>مرحله ۲: انتخاب خدمات و متخصص</h4>
            
            <div className="form-group">
              <label>متخصص</label>
              <select 
                className="input-field"
                value={formData.specialistId}
                onChange={e => setFormData({...formData, specialistId: e.target.value, serviceIds: []})}
              >
                <option value="">انتخاب کنید...</option>
                {specialistsResponse?.map((s: any) => (
                  <option key={s.id} value={s.id}>{s.user.firstName} {s.user.lastName}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>خدمات (چند انتخاب)</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--color-border)', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>
                {!formData.specialistId ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-tertiary)', fontSize: '0.9rem' }}>
                    لطفا ابتدا یک متخصص انتخاب کنید.
                  </div>
                ) : (() => {
                  const spec = specialistsResponse?.find((s: any) => s.id === formData.specialistId);
                  const availableServices = spec?.specialistServices || [];
                  if (availableServices.length === 0) {
                    return (
                      <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-tertiary)', fontSize: '0.9rem' }}>
                        این متخصص هیچ خدمتی ارائه نمی‌دهد.
                      </div>
                    );
                  }
                  return availableServices.map((ss: any) => (
                    <label key={ss.serviceId} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={formData.serviceIds.includes(ss.serviceId)}
                        onChange={() => toggleService(ss.serviceId)}
                      />
                      <span>{ss.service?.globalService?.name} ({ss.durationMinutes} دقیقه)</span>
                    </label>
                  ));
                })()}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setStep(1)}>قبلی</button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                disabled={!isStep2Valid}
                onClick={() => setStep(3)}
              >
                مرحله بعد
              </button>
            </div>
          </div>
        )}

        {step === 3 && (() => {
          const today = new Date();
          // Generate next 14 days
          const dates = Array.from({ length: 14 }).map((_, i) => {
            const d = new Date(today);
            d.setDate(today.getDate() + i);
            return d;
          });

          return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h4>مرحله ۳: تعیین زمان</h4>
            <div className="date-selector">
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>تاریخ</label>
              <div className="dates-scroll" style={{ paddingBottom: '0.5rem' }}>
                {dates.map(date => {
                  const dateStr = format(date, 'yyyy-MM-dd');
                  const isSelected = formData.date === dateStr;
                  return (
                    <button
                      key={dateStr}
                      className={`date-chip ${isSelected ? 'selected' : ''}`}
                      onClick={() => setFormData({...formData, date: dateStr, startTime: ''})}
                    >
                      <span className="day-name">{formatJalali(date, 'EEEE')}</span>
                      <span className="day-number">{formatJalali(date, 'd')}</span>
                      <span className="month-name">{formatJalali(date, 'MMMM')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="form-group">
              <label>ساعت شروع</label>
              <div className="times-grid" style={{ marginTop: '0.5rem' }}>
                {checkingAvailability ? (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '1rem', color: 'var(--color-text-secondary)' }}>در حال بررسی...</div>
                ) : !availabilityResponse || availabilityResponse.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '1rem', color: 'var(--color-error)' }}>زمان خالی در این روز وجود ندارد.</div>
                ) : (
                  availabilityResponse.map((slot: any, idx: number) => {
                    const slotTimeDisplay = toTehranTime(slot.startTime);
                    const isSelected = formData.startTime === slot.startTime;
                    
                    if (!slot.isAvailable) return null;

                    return (
                      <button
                        key={idx}
                        className={`time-chip ${isSelected ? 'selected' : ''}`}
                        onClick={() => setFormData({...formData, startTime: slot.startTime})}
                        style={isSelected ? {} : { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}
                      >
                        {slotTimeDisplay}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => setStep(2)}>قبلی</button>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                disabled={!isStep3Valid || createAppointmentMutation.isPending}
                onClick={() => createAppointmentMutation.mutate()}
              >
                {createAppointmentMutation.isPending ? 'در حال ثبت...' : 'ثبت نهایی نوبت'}
              </button>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
}
