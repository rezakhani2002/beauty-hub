'use client';

import { useAuth } from '@/contexts/AuthContext';
import { Store, Clock, PhoneCall } from 'lucide-react';
import Link from 'next/link';
import { UserRole } from '@beautyhub/shared';

export default function PendingApprovalPage() {
  const { user, logout } = useAuth();

  // Basic sanity check, if they reached here but are verified, or not a receptionist, we don't need to show this
  // However the layout guard already handles the redirects.
  
  return (
    <div className="dashboard-page" style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '80vh' 
    }}>
      <div className="card" style={{ 
        maxWidth: '500px', 
        padding: '3rem 2rem', 
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.5rem'
      }}>
        <div style={{
          width: '80px',
          height: '80px',
          borderRadius: '50%',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          color: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1rem'
        }}>
          <Clock size={40} />
        </div>

        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>درخواست شما در حال بررسی است</h1>
        
        <p style={{ color: 'var(--color-text-secondary)', lineHeight: 1.8 }}>
          کاربر گرامی، {user?.firstName} {user?.lastName} عزیز. اطلاعات کسب‌وکار شما با موفقیت در سیستم ثبت شده است.
          <br /><br />
          حساب کاربری شما در حال حاضر در انتظار تایید مدیریت است. همکاران ما به زودی جهت تکمیل فرآیند ثبت‌نام و فعال‌سازی پنل با شما تماس خواهند گرفت.
        </p>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          backgroundColor: 'rgba(0,0,0,0.03)',
          padding: '1rem',
          borderRadius: '12px',
          width: '100%',
          marginTop: '1rem'
        }}>
          <PhoneCall size={20} style={{ color: 'var(--color-text-secondary)' }} />
          <span style={{ fontSize: '0.95rem', color: 'var(--color-text-secondary)' }}>
            از شکیبایی شما سپاسگزاریم
          </span>
        </div>

        <button 
          onClick={logout} 
          className="btn btn-outline" 
          style={{ width: '100%', marginTop: '1rem' }}
        >
          خروج از حساب کاربری
        </button>
      </div>
    </div>
  );
}
