'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { Search, User, Phone, FileText, Calendar, X, Edit3, Trash2 } from 'lucide-react';
import { format as formatJalali } from 'date-fns-jalali';
import { useToast } from '@/contexts/ToastContext';

export default function ClientsClient() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchPhone, setSearchPhone] = useState('');
  const [debouncedPhone, setDebouncedPhone] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [notesEditMode, setNotesEditMode] = useState(false);
  const [currentNotes, setCurrentNotes] = useState('');
  
  // Pagination state
  const [page, setPage] = useState(1);
  const limit = 20;

  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<{ id: string; firstName: string; lastName: string; phone: string } | null>(null);

  // Debounce search
  useState(() => {
    const handler = setTimeout(() => {
      setDebouncedPhone(searchPhone);
    }, 500);
    return () => clearTimeout(handler);
  });

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['clients-search', debouncedPhone],
    queryFn: async () => {
      if (debouncedPhone.length < 3) return [];
      const res = await apiClient.get('/clients/search', { params: { phone: debouncedPhone } });
      return res.data.data;
    },
    enabled: debouncedPhone.length >= 3,
  });

  const { data: allClientsData, isLoading: isLoadingAll } = useQuery({
    queryKey: ['clients-all', page],
    queryFn: async () => {
      const res = await apiClient.get('/clients', { params: { page, limit } });
      return res.data.data; // { items, total, page, limit, totalPages }
    },
  });

  const { data: clientProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['client-profile', selectedClientId],
    queryFn: async () => {
      const res = await apiClient.get(`/clients/${selectedClientId}`);
      return res.data.data;
    },
    enabled: !!selectedClientId,
  });

  const updateNotesMutation = useMutation({
    mutationFn: async () => {
      await apiClient.patch(`/clients/${selectedClientId}/notes`, { notes: currentNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-profile', selectedClientId] });
      setNotesEditMode(false);
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ثبت یادداشت', 'error');
    }
  });

  const handleNotesEdit = () => {
    setCurrentNotes(clientProfile?.profile?.notes || '');
    setNotesEditMode(true);
  };

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/clients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients-all'] });
      queryClient.invalidateQueries({ queryKey: ['clients-search'] });
      setSelectedClientId(null);
      showToast('مشتری با موفقیت حذف شد.', 'success');
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در حذف مشتری', 'error');
    }
  });

  const handleDeleteClient = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm('آیا از حذف کامل این مشتری و تمامی سوابق او از سیستم اطمینان دارید؟ این عملیات غیرقابل بازگشت است.')) {
      deleteClientMutation.mutate(id);
    }
  };

  const updateClientMutation = useMutation({
    mutationFn: async (data: { id: string; firstName: string; lastName: string; phone: string }) => {
      await apiClient.patch(`/clients/${data.id}`, {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients-all'] });
      queryClient.invalidateQueries({ queryKey: ['clients-search'] });
      queryClient.invalidateQueries({ queryKey: ['client-profile', editingClient?.id] });
      setIsEditModalOpen(false);
      setEditingClient(null);
    },
    onError: (err: any) => {
      showToast(err.response?.data?.message || 'خطا در ویرایش مشتری', 'error');
    }
  });

  const handleEditClick = (user: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingClient({
      id: user.id,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      phone: user.phone || ''
    });
    setIsEditModalOpen(true);
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">مدیریت مشتریان</h1>
      </div>

      <div className="saas-card" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: 1, margin: 0 }}>
            <label>جستجوی مشتری (بر اساس شماره موبایل)</label>
            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-secondary)' }} size={20} />
              <input 
                type="text" 
                className="input-field" 
                placeholder="0912..." 
                dir="ltr"
                style={{ paddingRight: '3rem' }}
                value={searchPhone}
                onChange={(e) => {
                  setSearchPhone(e.target.value);
                  setDebouncedPhone(e.target.value);
                }}
              />
            </div>
          </div>
        </div>

        {debouncedPhone.length >= 3 ? (
          <div style={{ marginTop: '1rem' }}>
            {isSearching ? (
              <p>در حال جستجو...</p>
            ) : searchResults?.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>مشتری یافت نشد.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {searchResults?.map((user: any) => (
                  <div 
                    key={user.id} 
                    style={{ 
                      padding: '1rem', 
                      border: '1px solid var(--color-border)', 
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      background: selectedClientId === user.id ? 'rgba(79, 70, 229, 0.05)' : 'transparent'
                    }}
                    onClick={() => {
                      setSelectedClientId(user.id);
                      setNotesEditMode(false);
                    }}
                  >
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <div className="avatar">{user.firstName?.charAt(0) || <User size={16} />}</div>
                      <div>
                        <strong>{user.firstName} {user.lastName}</strong>
                        <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }} dir="ltr">{user.phone}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        onClick={(e) => handleEditClick(user, e)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
                        title="ویرایش"
                      >
                        <Edit3 size={18} />
                      </button>
                      <button 
                        onClick={(e) => handleDeleteClient(user.id, e)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)' }}
                        title="حذف"
                        disabled={deleteClientMutation.isPending}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={{ marginTop: '2rem' }}>
            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} />
              لیست تمام مشتریان
            </h3>
            {isLoadingAll ? (
              <p>در حال بارگذاری لیست مشتریان...</p>
            ) : !allClientsData?.items || allClientsData.items.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>هنوز مشتری ثبت نشده است.</p>
            ) : (
              <div className="table-responsive">
                <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'rgba(0,0,0,0.02)' }}>
                      <th style={{ padding: '1rem' }}>نام و نام خانوادگی</th>
                      <th style={{ padding: '1rem' }}>شماره موبایل</th>
                      <th style={{ padding: '1rem' }}>تاریخ ثبت نام</th>
                      <th style={{ padding: '1rem' }}>عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allClientsData.items.map((user: any) => (
                      <tr 
                        key={user.id} 
                        style={{ 
                          borderBottom: '1px solid var(--color-border)', 
                          cursor: 'pointer',
                          background: selectedClientId === user.id ? 'rgba(79, 70, 229, 0.05)' : 'transparent'
                        }}
                        onClick={() => {
                          setSelectedClientId(user.id);
                          setNotesEditMode(false);
                        }}
                      >
                        <td style={{ padding: '1rem', fontWeight: 500 }}>
                          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                            <div className="avatar" style={{ width: 32, height: 32, fontSize: '0.9rem' }}>{user.firstName?.charAt(0) || <User size={14} />}</div>
                            <span>{user.firstName} {user.lastName}</span>
                          </div>
                        </td>
                        <td style={{ padding: '1rem' }} dir="ltr">{user.phone}</td>
                        <td style={{ padding: '1rem', color: 'var(--color-text-secondary)' }}>
                          {user.createdAt ? formatJalali(new Date(user.createdAt), 'yyyy/MM/dd') : '-'}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button 
                              onClick={(e) => handleEditClick(user, e)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
                              title="ویرایش"
                            >
                              <Edit3 size={18} />
                            </button>
                            <button 
                              onClick={(e) => handleDeleteClient(user.id, e)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)' }}
                              title="حذف"
                              disabled={deleteClientMutation.isPending}
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                {allClientsData?.totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', padding: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
                    <button 
                      className="btn btn-outline" 
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.9rem' }}
                    >
                      قبلی
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '0 0.5rem', fontWeight: 500 }}>
                      صفحه {page} از {allClientsData.totalPages}
                    </div>
                    <button 
                      className="btn btn-outline" 
                      onClick={() => setPage(p => Math.min(allClientsData.totalPages, p + 1))}
                      disabled={page === allClientsData.totalPages}
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.9rem' }}
                    >
                      بعدی
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedClientId && clientProfile && !isLoadingProfile && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem', alignItems: 'start' }}>
          {/* Notes Sidebar */}
          <div className="saas-card" style={{ padding: '1.5rem', position: 'sticky', top: '2rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <FileText size={20} />
              پرونده پزشکی / یادداشت
            </h3>
            
            {notesEditMode ? (
              <div>
                <textarea 
                  className="input-field" 
                  rows={6}
                  value={currentNotes}
                  onChange={(e) => setCurrentNotes(e.target.value)}
                  placeholder="حساسیت‌ها، سوابق پزشکی و توضیحات مهم..."
                  style={{ marginBottom: '1rem' }}
                ></textarea>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button 
                    className="search-btn" 
                    onClick={() => updateNotesMutation.mutate()}
                    disabled={updateNotesMutation.isPending}
                    style={{ flex: 1, padding: '8px 16px' }}
                  >
                    {updateNotesMutation.isPending ? 'در حال ثبت...' : 'ذخیره'}
                  </button>
                  <button 
                    className="btn-editorial-secondary" 
                    onClick={() => setNotesEditMode(false)}
                    style={{ flex: 1, padding: '8px 16px' }}
                  >
                    انصراف
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ minHeight: '100px', whiteSpace: 'pre-wrap', color: clientProfile.profile?.notes ? 'inherit' : 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                  {clientProfile.profile?.notes || 'یادداشتی برای این مشتری ثبت نشده است.'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <button className="btn-editorial-secondary" style={{ width: '100%', padding: '8px 16px' }} onClick={handleNotesEdit}>
                    ویرایش یادداشت‌ها
                  </button>
                  <button 
                    className="btn-editorial-secondary" 
                    style={{ width: '100%', padding: '8px 16px', color: 'var(--color-error)', borderColor: 'var(--color-error)' }} 
                    onClick={(e) => selectedClientId && handleDeleteClient(selectedClientId, e)}
                    disabled={deleteClientMutation.isPending}
                  >
                    {deleteClientMutation.isPending ? 'در حال حذف...' : 'حذف کامل مشتری'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* History */}
          <div className="saas-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Calendar size={20} />
              سوابق مراجعات
            </h3>
            
            {clientProfile.appointments.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>سابقه مراجعه‌ای وجود ندارد.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {clientProfile.appointments.map((apt: any) => (
                  <div key={apt.id} style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <strong>{formatJalali(new Date(apt.startTime), 'EEEE d MMMM yyyy')}</strong>
                      <span className="badge" style={{ background: '#f1f5f9' }}>{apt.status}</span>
                    </div>
                    <div style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      متخصص: {apt.specialist.user.firstName} {apt.specialist.user.lastName}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {apt.services.map((s: any) => (
                        <span key={s.id} className="badge badge-blue" style={{ fontSize: '0.8rem' }}>
                          {s.service.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Edit Client Modal */}
      {isEditModalOpen && editingClient && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3>ویرایش اطلاعات مشتری</h3>
              <button onClick={() => setIsEditModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>نام</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={editingClient.firstName}
                  onChange={e => setEditingClient({...editingClient, firstName: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>نام خانوادگی</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={editingClient.lastName}
                  onChange={e => setEditingClient({...editingClient, lastName: e.target.value})}
                />
              </div>
              <div className="form-group">
                <label>شماره موبایل</label>
                <input 
                  type="text" 
                  className="input-field" 
                  dir="ltr"
                  value={editingClient.phone}
                  onChange={e => setEditingClient({...editingClient, phone: e.target.value})}
                />
              </div>

              <button 
                className="btn btn-primary" 
                style={{ marginTop: '1rem' }}
                onClick={() => updateClientMutation.mutate(editingClient)}
                disabled={updateClientMutation.isPending || !editingClient.firstName || !editingClient.lastName || editingClient.phone.length < 10}
              >
                {updateClientMutation.isPending ? 'در حال ثبت...' : 'ذخیره تغییرات'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
