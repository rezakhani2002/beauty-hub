'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { X, Save, Clock } from 'lucide-react';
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

interface ScheduleModalProps {
  specialistId: string;
  specialistName: string;
  onClose: () => void;
}

export default function ScheduleModal({ specialistId, specialistName, onClose }: ScheduleModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  // Initialize schedule with default values
  const [schedules, setSchedules] = useState(
    DAYS_OF_WEEK.map(day => ({
      dayOfWeek: day.key,
      isActive: false,
      startTime: '00:00',
      endTime: '23:59'
    }))
  );

  const { data: existingSchedules, isLoading } = useQuery({
    queryKey: ['specialist-schedule', specialistId],
    queryFn: async () => {
      const res = await apiClient.get(`/specialists/${specialistId}/schedule`);
      return res.data.data;
    }
  });

  useEffect(() => {
    if (existingSchedules && existingSchedules.length > 0) {
      // Map existing schedules over defaults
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
          startTime: '00:00',
          endTime: '23:59'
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
      queryClient.invalidateQueries({ queryKey: ['specialist-schedule', specialistId] });
      onClose();
    },
    onError: (err: any) => {
      showToast('خطا در ذخیره ساعت کاری: ' + (err.response?.data?.message || err.message), 'error');
    }
  });

  const handleSave = () => {
    // Only send the array, mapped to backend requirements
    const payload = schedules.map(s => ({
      ...s,
      dayOfWeek: DAY_KEY_MAP[s.dayOfWeek], // Convert to numeric enum for backend
      startTime: s.startTime.substring(0, 5), // Ensure HH:mm format
      endTime: s.endTime.substring(0, 5)
    }));
    saveMutation.mutate(payload);
  };

  const updateDay = (dayKey: string, field: string, value: any) => {
    setSchedules(prev => prev.map(s => 
      s.dayOfWeek === dayKey ? { ...s, [field]: value } : s
    ));
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '600px', width: '90%' }}>
        <div className="modal-header">
          <h2>ساعت کاری: {specialistName}</h2>
          <button className="btn-icon" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {isLoading ? (
            <div className="loading-spinner">در حال بارگذاری...</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                روزهای کاری و ساعات حضور متخصص را تعیین کنید. روزهای غیرفعال به عنوان مرخصی در نظر گرفته می‌شوند.
              </p>
              
              {DAYS_OF_WEEK.map(day => {
                const schedule = schedules.find(s => s.dayOfWeek === day.key)!;
                return (
                  <div key={day.key} style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '1rem',
                    padding: '1rem',
                    background: schedule.isActive ? 'var(--color-neutral-0)' : 'var(--color-neutral-50)',
                    border: '1px solid',
                    borderColor: schedule.isActive ? 'var(--color-primary-200)' : 'var(--color-neutral-200)',
                    borderRadius: 'var(--radius-lg)',
                    opacity: schedule.isActive ? 1 : 0.6,
                    transition: 'all var(--transition-base)'
                  }}>
                    <div style={{ flex: '0 0 100px', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input 
                        type="checkbox" 
                        id={`check-${day.key}`}
                        checked={schedule.isActive}
                        onChange={(e) => updateDay(day.key, 'isActive', e.target.checked)}
                        style={{ width: '18px', height: '18px', accentColor: 'var(--color-primary-500)' }}
                      />
                      <label htmlFor={`check-${day.key}`} style={{ fontWeight: 'bold', cursor: 'pointer' }}>{day.label}</label>
                    </div>

                    {schedule.isActive ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, justifyContent: 'flex-end' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>از</span>
                          <input 
                            type="time" 
                            className="input-field" 
                            value={schedule.startTime}
                            onChange={(e) => updateDay(day.key, 'startTime', e.target.value)}
                            style={{ padding: '0.4rem', minWidth: '100px' }}
                          />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>تا</span>
                          <input 
                            type="time" 
                            className="input-field" 
                            value={schedule.endTime}
                            onChange={(e) => updateDay(day.key, 'endTime', e.target.value)}
                            style={{ padding: '0.4rem', minWidth: '100px' }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div style={{ flex: 1, textAlign: 'left', color: 'var(--color-text-tertiary)', fontSize: '0.9rem' }}>
                        تعطیل
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>انصراف</button>
          <button 
            className="btn btn-primary" 
            onClick={handleSave} 
            disabled={saveMutation.isPending || isLoading}
          >
            {saveMutation.isPending ? 'در حال ذخیره...' : (
              <>
                <Save size={18} />
                ذخیره تغییرات
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
