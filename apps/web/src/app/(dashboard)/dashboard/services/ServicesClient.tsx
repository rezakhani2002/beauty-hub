'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Plus, Scissors, Clock, Trash2, Edit } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

export default function ServicesClient() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [isAddingService, setIsAddingService] = useState(false);
  const [editServiceId, setEditServiceId] = useState<string | null>(null);
  
  const initialFormState = {
    globalServiceId: '',
    postCareInstructions: '',
  };
  const [formData, setFormData] = useState(initialFormState);
  const [editServiceName, setEditServiceName] = useState('');

  // Fetch Services
  const { data: services, isLoading } = useQuery({
    queryKey: ['services'],
    queryFn: async () => {
      const res = await apiClient.get(`/catalog/services`);
      return res.data.data;
    }
  });

  // Fetch Global Services
  const { data: globalCategories } = useQuery({
    queryKey: ['global-services'],
    queryFn: async () => {
      const res = await apiClient.get(`/catalog/global`);
      return res.data.data;
    }
  });

  // Create Service Mutation
  const createServiceMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await apiClient.post(`/catalog/services`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      setIsAddingService(false);
      setFormData(initialFormState);
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ثبت خدمت', 'error');
    }
  });

  // Update Service Mutation
  const updateServiceMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string, payload: any }) => {
      const res = await apiClient.patch(`/catalog/services/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      setEditServiceId(null);
      setFormData(initialFormState);
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ویرایش خدمت', 'error');
    }
  });

  // Delete Service Mutation
  const deleteServiceMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.delete(`/catalog/services/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در حذف خدمت', 'error');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((editServiceId || formData.globalServiceId)) {
      if (editServiceId) {
        const payload = {
          postCareInstructions: formData.postCareInstructions,
        };
        updateServiceMutation.mutate({ id: editServiceId, payload });
      } else {
        createServiceMutation.mutate(formData);
      }
    }
  };

  const handleEditClick = (service: any) => {
    setIsAddingService(false);
    setEditServiceId(service.id);
    setEditServiceName(service.globalService.name);
    setFormData({
      globalServiceId: service.globalServiceId,
      postCareInstructions: service.postCareInstructions || '',
    });
  };

  const handleDeleteClick = (id: string) => {
    if (window.confirm('آیا از حذف این خدمت اطمینان دارید؟')) {
      deleteServiceMutation.mutate(id);
    }
  };

  const cancelForm = () => {
    setIsAddingService(false);
    setEditServiceId(null);
    setFormData(initialFormState);
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">مدیریت خدمات</h1>
        <button 
          className="search-btn" style={{ padding: '8px 16px' }}
          onClick={() => {
            setEditServiceId(null);
            setFormData(initialFormState);
            setIsAddingService(true);
          }}
          disabled={isAddingService || editServiceId !== null}
        >
          <Plus size={18} />
          خدمت جدید
        </button>
      </div>

      {(isAddingService || editServiceId) && (
        <form onSubmit={handleSubmit} className="saas-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h4 style={{ margin: 0, paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-light)', color: 'var(--color-primary-600)' }}>
            {editServiceId ? 'ویرایش خدمت' : 'ثبت خدمت جدید'}
          </h4>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>نام خدمت</label>
              {editServiceId ? (
                <input 
                  type="text" 
                  className="input-field" 
                  value={editServiceName}
                  disabled
                />
              ) : (
                <select
                  className="input-field"
                  value={formData.globalServiceId}
                  onChange={(e) => setFormData({...formData, globalServiceId: e.target.value})}
                  required
                >
                  <option value="">انتخاب کنید...</option>
                  {globalCategories?.map((cat: any) => (
                    <optgroup key={cat.id} label={cat.name}>
                      {cat.globalServices.map((gs: any) => (
                        <option key={gs.id} value={gs.id}>{gs.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              )}
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>توصیه‌های بعد از خدمت (اختیاری)</label>
              <input 
                type="text" 
                className="input-field" 
                value={formData.postCareInstructions}
                onChange={(e) => setFormData({...formData, postCareInstructions: e.target.value})}
                placeholder="مثلا: تا ۲۴ ساعت آب نزنید"
              />
            </div>
          </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button type="submit" className="search-btn" style={{ padding: '8px 16px' }} disabled={createServiceMutation.isPending || updateServiceMutation.isPending}>
                {editServiceId ? 'ذخیره تغییرات' : 'ثبت خدمت'}
              </button>
              <button type="button" className="btn-editorial-secondary" style={{ padding: '8px 16px' }} onClick={cancelForm}>
                انصراف
              </button>
            </div>
        </form>
      )}

      {isLoading ? (
        <div className="loading-spinner">در حال بارگذاری...</div>
      ) : services?.length === 0 ? (
        <div className="empty-state card">
          <Scissors size={48} className="empty-icon" />
          <h3>هیچ خدمتی ثبت نشده است</h3>
          <p>شما هنوز هیچ خدمتی را برای ارائه ثبت نکرده‌اید.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: '1rem 1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
            {services?.map((service: any) => (
              <div key={service.id} className="saas-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', background: service.isActive ? 'var(--bg-surface)' : 'var(--color-neutral-100)', opacity: service.isActive ? 1 : 0.6 }}>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '1.1rem' }}>{service.globalService?.name}</h4>
                  {service.globalService?.description && (
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--color-text-tertiary)' }}>
                      {service.globalService.description}
                    </p>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                  
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button 
                      className="btn btn-outline btn-sm" 
                      title="ویرایش" 
                      onClick={() => handleEditClick(service)}
                    >
                      <Edit size={14} />
                    </button>
                    <button 
                      className="btn btn-outline btn-sm" 
                      style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }} 
                      title="حذف" 
                      onClick={() => handleDeleteClick(service.id)}
                      disabled={deleteServiceMutation.isPending}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
