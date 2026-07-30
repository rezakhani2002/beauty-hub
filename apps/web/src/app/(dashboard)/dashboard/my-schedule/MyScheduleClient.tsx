'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Save, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@beautyhub/shared';
import { useRouter } from 'next/navigation';
import { useToast } from '@/contexts/ToastContext';

const DAYS_OF_WEEK = [
  { key: 'SATURDAY', label: 'شنبه' },
  { key: 'SUNDAY', label: 'یکشنبه' },
  { key: 'MONDAY', label: 'دوشنبه' },
  { key: 'TUESDAY', label: 'سه‌شنبه' },
  { key: 'WEDNESDAY', label: 'چهارشنبه' },
  { key: 'THURSDAY', label: 'پنج‌شنبه' },
  { key: 'FRIDAY', label: 'جمعه' }
];

export default function MyScheduleClient() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { showToast } = useToast();
  const specialistId = user?.specialistProfile?.id;

  useEffect(() => {
    if (user && user.role !== UserRole.SPECIALIST) {
      router.push('/dashboard');
    }
  }, [user, router]);

  const [schedules, setSchedules] = useState(
    DAYS_OF_WEEK.map(day => ({
      dayOfWeek: day.key,
      isActive: false,
      startTime: '09:00',
      endTime: '18:00'
    }))
  );

  const { data: existingSchedules, isLoading } = useQuery({
    queryKey: ['my-schedule', specialistId],
    queryFn: async () => {
      if (!specialistId) return [];
      const res = await apiClient.get(`/specialists/${specialistId}/schedule`);
      return res.data.data;
    },
    enabled: !!specialistId
  });

  useEffect(() => {
    if (existingSchedules && existingSchedules.length > 0) {
      const updatedSchedules = DAYS_OF_WEEK.map(day => {
        const existing = existingSchedules.find((s: any) => s.dayOfWeek === day.key);
        if (existing) {
          return {
            dayOfWeek: day.key,
            isActive: existing.isActive,
            startTime: existing.startTime,
            endTime: existing.endTime
          };
        }
        return {
          dayOfWeek: day.key,
          isActive: false,
          startTime: '09:00',
          endTime: '18:00'
        };
      });
      setSchedules(updatedSchedules);
    }
  }, [existingSchedules]);

  const DAY_KEY_MAP: Record<string, number> = {
    SATURDAY: 0,
    SUNDAY: 1,
    MONDAY: 2,
    TUESDAY: 3,
    WEDNESDAY: 4,
    THURSDAY: 5,
    FRIDAY: 6
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await apiClient.post(`/specialists/${specialistId}/schedule`, { schedules: payload });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-schedule', specialistId] });
      showToast('ساعت کاری شما با موفقیت ذخیره شد.', 'success');
    },
    onError: (err: any) => {
      showToast('خطا در ذخیره ساعت کاری: ' + (err.response?.data?.message || err.message), 'error');
    }
  });

  const handleSave = () => {
    const payload = schedules.map(s => ({
      ...s,
      dayOfWeek: DAY_KEY_MAP[s.dayOfWeek],
      startTime: s.startTime.substring(0, 5),
      endTime: s.endTime.substring(0, 5)
    }));
    
    saveMutation.mutate(payload);
  };

  const handleScheduleChange = (dayKey: string, field: string, value: any) => {
    setSchedules(prev => prev.map(s => {
      if (s.dayOfWeek === dayKey) {
        return { ...s, [field]: value };
      }
      return s;
    }));
  };

  if (!user || user.role !== UserRole.SPECIALIST) {
    return <div className="loading-spinner">در حال بارگذاری...</div>;
  }

  if (!specialistId) {
    return (
      <div className="empty-state card">
        <Clock size={48} className="empty-icon" />
        <h3>پروفایل تخصص یافت نشد</h3>
        <p>لطفاً با مدیریت مجموعه تماس بگیرید.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">ساعت کاری من</h1>
        <button 
          className="search-btn" 
          onClick={handleSave} 
          disabled={saveMutation.isPending}
          style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <Save size={18} />
          {saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
        </button>
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
          روزها و ساعات حضور خود را مشخص کنید. در روزهایی که غیرفعال هستند، امکان رزرو نوبت برای شما وجود نخواهد داشت.
        </p>

        {isLoading ? (
          <div className="loading-spinner">در حال بارگذاری...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {schedules.map((schedule) => {
              const dayLabel = DAYS_OF_WEEK.find(d => d.key === schedule.dayOfWeek)?.label;
              
              return (
                <div key={schedule.dayOfWeek} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', background: schedule.isActive ? 'var(--bg-surface)' : 'var(--color-neutral-100)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
                  <div style={{ flexBasis: '120px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input 
                      type="checkbox" 
                      checked={schedule.isActive}
                      onChange={(e) => handleScheduleChange(schedule.dayOfWeek, 'isActive', e.target.checked)}
                      id={`day-${schedule.dayOfWeek}`}
                    />
                    <label htmlFor={`day-${schedule.dayOfWeek}`} style={{ fontWeight: 'bold', cursor: 'pointer' }}>{dayLabel}</label>
                  </div>
                  
                  {schedule.isActive ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.85rem' }}>از:</label>
                        <input 
                          type="time" 
                          className="input-field" 
                          value={schedule.startTime}
                          onChange={(e) => handleScheduleChange(schedule.dayOfWeek, 'startTime', e.target.value)}
                          style={{ padding: '4px 8px', width: '120px' }}
                          required
                        />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.85rem' }}>تا:</label>
                        <input 
                          type="time" 
                          className="input-field" 
                          value={schedule.endTime}
                          onChange={(e) => handleScheduleChange(schedule.dayOfWeek, 'endTime', e.target.value)}
                          style={{ padding: '4px 8px', width: '120px' }}
                          required
                        />
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: 'var(--color-text-tertiary)', flex: 1, fontSize: '0.9rem' }}>
                      غیرفعال (تعطیل)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
