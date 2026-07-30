'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Plus, Users, Phone, User as UserIcon, CalendarDays, Edit, Trash2 } from 'lucide-react';
import ScheduleModal from '@/components/dashboard/ScheduleModal';
import { useToast } from '@/contexts/ToastContext';

export default function StaffClient() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isAddingStaff, setIsAddingStaff] = useState(false);
  const [editStaffId, setEditStaffId] = useState<string | null>(null);
  const initialFormState = {
    phone: '',
    firstName: '',
    lastName: '',
    role: 'SPECIALIST', // Default to specialist
    services: [] as { serviceId: string; durationMinutes: number; price: number }[],
    bio: ''
  };
  const [formData, setFormData] = useState(initialFormState);
  const [selectedScheduleSpec, setSelectedScheduleSpec] = useState<{id: string, name: string} | null>(null);

  // Fetch Services
  const { data: services } = useQuery({
    queryKey: ['services'],
    queryFn: async () => {
      const res = await apiClient.get(`/catalog/services`);
      return res.data.data;
    }
  });

  // Fetch Staff
  const { data: staffList, isLoading } = useQuery({
    queryKey: ['staff'],
    queryFn: async () => {
      const res = await apiClient.get(`/tenants/staff`);
      return res.data.data;
    }
  });

  // Create Staff Mutation
  const createStaffMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        phone: formData.phone,
        firstName: formData.firstName,
        lastName: formData.lastName,
        role: formData.role,
        bio: formData.role === 'SPECIALIST' ? formData.bio : undefined,
        services: formData.role === 'SPECIALIST' ? formData.services : undefined
      };
      const res = await apiClient.post(`/tenants/staff`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setIsAddingStaff(false);
      setFormData(initialFormState);
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ثبت پرسنل', 'error');
    }
  });

  // Update Staff Mutation
  const updateStaffMutation = useMutation({
    mutationFn: async (id: string) => {
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        role: formData.role,
        bio: formData.role === 'SPECIALIST' ? formData.bio : undefined,
        services: formData.role === 'SPECIALIST' ? formData.services : undefined
      };
      const res = await apiClient.patch(`/tenants/staff/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setEditStaffId(null);
      setFormData(initialFormState);
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ویرایش پرسنل', 'error');
    }
  });

  // Delete Staff Mutation
  const deleteStaffMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.delete(`/tenants/staff/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff'] });
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در حذف پرسنل', 'error');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.firstName && formData.lastName) {
      if (editStaffId) {
        updateStaffMutation.mutate(editStaffId);
      } else {
        if (!formData.phone) {
           showToast('شماره موبایل الزامی است', 'warning');
           return;
        }
        createStaffMutation.mutate();
      }
    }
  };

  const handleEditClick = (staff: any) => {
    setIsAddingStaff(false);
    setEditStaffId(staff.id);
    const profile = staff.specialistProfile;
    setFormData({
      phone: staff.phone,
      firstName: staff.firstName,
      lastName: staff.lastName,
      role: staff.role,
      services: profile?.specialistServices ? profile.specialistServices.map((s: any) => ({
        serviceId: s.serviceId,
        durationMinutes: s.durationMinutes,
        price: Number(s.price)
      })) : [],
      bio: profile?.bio || ''
    });
  };

  const handleDeleteClick = (id: string) => {
    if (window.confirm('آیا از حذف این پرسنل اطمینان دارید؟')) {
      deleteStaffMutation.mutate(id);
    }
  };

  const cancelForm = () => {
    setIsAddingStaff(false);
    setEditStaffId(null);
    setFormData(initialFormState);
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">مدیریت پرسنل</h1>
        <button 
          className="search-btn" 
          style={{ padding: '8px 16px' }}
          onClick={() => {
            setEditStaffId(null);
            setFormData(initialFormState);
            setIsAddingStaff(true);
          }}
          disabled={isAddingStaff || editStaffId !== null}
        >
          <Plus size={18} />
          متخصص جدید
        </button>
      </div>

      {(isAddingStaff || editStaffId) && (
        <form onSubmit={handleSubmit} className="saas-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <h3 style={{ margin: 0, paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-light)', color: 'var(--color-primary-600)' }}>
              {editStaffId ? 'ویرایش اطلاعات پرسنل' : 'افزودن پرسنل جدید'}
            </h3>
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label>نقش (سمت)</label>
            <select className="input-field" value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} required>
              <option value="SPECIALIST">متخصص (ارائه‌دهنده خدمات)</option>
              <option value="RECEPTIONIST">پذیرش / منشی (مدیریت نوبت‌ها)</option>
            </select>
          </div>
          <div className="form-group">
            <label>نام</label>
            <input type="text" className="input-field" value={formData.firstName} onChange={(e) => setFormData({...formData, firstName: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>نام خانوادگی</label>
            <input type="text" className="input-field" value={formData.lastName} onChange={(e) => setFormData({...formData, lastName: e.target.value})} required />
          </div>
          <div className="form-group">
            <label>شماره موبایل</label>
            <input 
              type="tel" 
              dir="ltr" 
              className="input-field ltr-input" 
              value={formData.phone} 
              onChange={(e) => setFormData({...formData, phone: e.target.value})} 
              required={!editStaffId}
              disabled={editStaffId !== null} 
              placeholder={editStaffId ? "غیرقابل ویرایش" : "09..."}
            />
          </div>
          {formData.role === 'SPECIALIST' && (
            <>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>خدمات ارائه شده</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', background: 'var(--color-neutral-100)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                  {services?.map((svc: any) => {
                    const isSelected = formData.services.some(s => s.serviceId === svc.id);
                    const selectedService = formData.services.find(s => s.serviceId === svc.id);
                    return (
                      <div key={svc.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.5rem', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-light)' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: isSelected ? 'bold' : 'normal' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData(prev => ({
                                  ...prev,
                                  services: [...prev.services, { serviceId: svc.id, durationMinutes: 30, price: 0 }]
                                }));
                              } else {
                                setFormData(prev => ({
                                  ...prev,
                                  services: prev.services.filter(s => s.serviceId !== svc.id)
                                }));
                              }
                            }}
                          />
                          <span>{svc.globalService.name}</span>
                        </label>
                        {isSelected && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem', paddingRight: '1.5rem' }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label style={{ fontSize: '0.85rem' }}>قیمت (تومان)</label>
                              <input 
                                type="number" 
                                className="input-field" 
                                style={{ padding: '0.5rem' }}
                                value={selectedService?.price || ''}
                                onChange={(e) => {
                                  const newPrice = Number(e.target.value);
                                  setFormData(prev => ({
                                    ...prev,
                                    services: prev.services.map(s => s.serviceId === svc.id ? { ...s, price: newPrice } : s)
                                  }));
                                }}
                                placeholder="0"
                                required
                                min="0"
                                step="1000"
                              />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label style={{ fontSize: '0.85rem' }}>مدت زمان</label>
                              <select 
                                className="input-field"
                                style={{ padding: '0.5rem' }}
                                value={selectedService?.durationMinutes || 30}
                                onChange={(e) => {
                                  const newDuration = Number(e.target.value);
                                  setFormData(prev => ({
                                    ...prev,
                                    services: prev.services.map(s => s.serviceId === svc.id ? { ...s, durationMinutes: newDuration } : s)
                                  }));
                                }}
                              >
                                <option value={15}>۱۵ دقیقه</option>
                                <option value={30}>۳۰ دقیقه</option>
                                <option value={45}>۴۵ دقیقه</option>
                                <option value={60}>۱ ساعت</option>
                                <option value={90}>۱.۵ ساعت</option>
                                <option value={120}>۲ ساعت</option>
                                <option value={180}>۳ ساعت</option>
                                <option value={240}>۴ ساعت</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {(!services || services.length === 0) && (
                    <span style={{ color: 'var(--color-text-tertiary)' }}>هیچ خدمتی در سالن ثبت نشده است.</span>
                  )}
                </div>
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label>بیوگرافی (اختیاری)</label>
                <textarea className="input-field" rows={2} value={formData.bio} onChange={(e) => setFormData({...formData, bio: e.target.value})}></textarea>
              </div>
            </>
          )}
          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <button type="submit" className="search-btn" style={{ padding: '8px 16px' }} disabled={createStaffMutation.isPending || updateStaffMutation.isPending}>
              {editStaffId ? 'ذخیره تغییرات' : 'ثبت پرسنل'}
            </button>
            <button type="button" className="btn-editorial-secondary" style={{ padding: '8px 16px' }} onClick={cancelForm}>
              انصراف
            </button>
          </div>
        </form>
      )}



      {isLoading ? (
        <div className="loading-spinner">در حال بارگذاری...</div>
      ) : staffList?.length === 0 ? (
        <div className="empty-state card">
          <Users size={48} className="empty-icon" />
          <h3>هیچ پرسنلی ثبت نشده است</h3>
          <p>شما هنوز پرسنلی به مجموعه خود اضافه نکرده‌اید.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {staffList?.map((staff: any) => {
            const profile = staff.specialistProfile;
            const servicesText = (profile?.specialistServices && profile.specialistServices.length > 0) 
              ? profile.specialistServices.map((s: any) => s.service?.globalService?.name).join('، ') 
              : 'بدون تخصص مشخص';

            return (
            <div key={staff.id} className="saas-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', background: staff.isActive ? 'var(--bg-surface)' : 'var(--color-neutral-100)', opacity: staff.isActive ? 1 : 0.6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div className="avatar" style={{ width: '64px', height: '64px', fontSize: '2rem' }}>
                    {staff.firstName.charAt(0)}
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 4px 0', textDecoration: staff.isActive ? 'none' : 'line-through' }}>{staff.firstName} {staff.lastName}</h3>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', margin: '4px 0' }}>
                      <span style={{ fontSize: '0.75rem', padding: '2px 8px', background: 'var(--color-primary-100)', color: 'var(--color-primary-700)', borderRadius: '12px', fontWeight: 'bold' }}>
                        {staff.role === 'SPECIALIST' ? 'متخصص' : 'پذیرش'}
                      </span>
                    </div>
                    {staff.role === 'SPECIALIST' && (
                      <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }} title={servicesText}>{servicesText}</p>
                    )}
                  </div>
                </div>
                
                {staff.isActive ? (
                   <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                     <button 
                       onClick={() => handleEditClick(staff)}
                       style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)', padding: '4px' }}
                       title="ویرایش"
                     >
                       <Edit size={20} />
                     </button>
                     <button 
                       onClick={() => handleDeleteClick(staff.id)}
                       style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)', padding: '4px' }}
                       title="حذف"
                     >
                       <Trash2 size={20} />
                     </button>
                   </div>
                ) : (
                   <span style={{ fontSize: '0.8rem', color: 'var(--color-error)', flexShrink: 0 }}>(حذف شده)</span>
                )}
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '1rem 0', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                  <Phone size={16} /> <span dir="ltr">{staff.phone}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                  <UserIcon size={16} /> عضویت: {new Date(staff.createdAt).toLocaleDateString('fa-IR')}
                </div>
              </div>
              
              {staff.role === 'SPECIALIST' && (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-outline" style={{ flexGrow: 1 }} onClick={() => setSelectedScheduleSpec({ id: staff.specialistProfile?.id ?? staff.id, name: `${staff.firstName} ${staff.lastName}` })} disabled={!staff.isActive || !staff.specialistProfile}>
                    <CalendarDays size={16} /> ساعت کاری
                  </button>
                </div>
              )}
            </div>
          )})}
        </div>
      )}

      {selectedScheduleSpec && (
        <ScheduleModal 
          specialistId={selectedScheduleSpec.id}
          specialistName={selectedScheduleSpec.name}
          onClose={() => setSelectedScheduleSpec(null)}
        />
      )}
    </div>
  );
}
