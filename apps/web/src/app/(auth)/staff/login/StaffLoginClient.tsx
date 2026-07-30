'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Phone, Lock, AlertCircle, ArrowRight, Home } from 'lucide-react';
import Link from 'next/link';
import { UserRole } from '@beautyhub/shared';

const toEnglishDigits = (str: string) => {
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.replace(/[۰-۹]/g, w => persian.indexOf(w).toString())
            .replace(/[٠-٩]/g, w => arabic.indexOf(w).toString());
};

export default function StaffLoginClient() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/dashboard';

  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const sendOtpMutation = useMutation({
    mutationFn: async (phoneNum: string) => {
      const res = await apiClient.post('/auth/otp/send', { phone: phoneNum });
      return res.data;
    },
    onSuccess: () => {
      setErrorMsg('');
      setStep(2);
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'خطا در ارسال کد تایید');
    }
  });

  const verifyOtpMutation = useMutation({
    mutationFn: async (data: { phone: string; code: string }) => {
      const res = await apiClient.post('/auth/otp/verify', data);
      return res.data;
    },
    onSuccess: (data) => {
      const { accessToken, refreshToken, user } = data.data;
      if (user.role === UserRole.CLIENT) {
        // Business login is only for staff/admins
        setErrorMsg('شما دسترسی پرسنل یا مدیر ندارید.');
        return;
      }
      login(accessToken, refreshToken, user);
      // Redirect super admin to admin panel
      if (user.role === UserRole.SUPER_ADMIN) {
        router.push('/admin');
      } else {
        router.push(redirectUrl);
      }
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'کد وارد شده صحیح نیست');
    }
  });

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 10) {
      setErrorMsg('شماره موبایل نامعتبر است');
      return;
    }
    sendOtpMutation.mutate(phone);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 4) {
      setErrorMsg('کد تایید نامعتبر است');
      return;
    }
    verifyOtpMutation.mutate({ phone, code: otp });
  };

  return (
    <div className="auth-container" style={{ background: '#f8fafc' }}>
      <div className="auth-card card" style={{ borderTop: '4px solid var(--color-primary-600)', position: 'relative' }}>
        <Link href="/" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', color: 'var(--color-text-tertiary)' }}>
          <Home size={20} />
        </Link>
        <div className="auth-header" style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <Image src="/logo.png" alt="BeautyHub Logo" width={80} height={80} style={{ margin: '0 auto', display: 'block', marginBottom: '1rem' }} />
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-neutral-900)' }}>ورود پرسنل و مدیران</h1>
          <p style={{ color: 'var(--color-text-secondary)' }}>
            {step === 1 ? 'شماره موبایل ثبت شده در سیستم را وارد کنید.' : 'کد تایید پیامک شده را وارد کنید.'}
          </p>
        </div>

        {errorMsg && (
          <div className="form-error" style={{ padding: '12px', backgroundColor: 'var(--color-error-100)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="auth-form">
            <div className="form-group">
              <label className="form-label">شماره موبایل</label>
              <div className="form-input-wrapper">
                <Phone size={18} className="form-input-icon" />
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="09123456789"
                  className="form-input ltr-input"
                  value={phone}
                  onChange={(e) => { setErrorMsg(''); setPhone(toEnglishDigits(e.target.value)); }}
                  autoFocus
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary btn-block btn-lg"
              disabled={sendOtpMutation.isPending}
            >
              {sendOtpMutation.isPending ? 'در حال ارسال...' : 'دریافت کد ورود'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="auth-form">
            <div className="form-group">
              <label className="form-label">کد تایید ارسال شده به {phone}</label>
              <div className="form-input-wrapper">
                <Lock size={18} className="form-input-icon" />
                <input
                  type="text"
                  dir="ltr"
                  placeholder="------"
                  maxLength={6}
                  className="form-input ltr-input text-center tracking-widest"
                  value={otp}
                  onChange={(e) => { setErrorMsg(''); setOtp(toEnglishDigits(e.target.value)); }}
                  autoFocus
                />
              </div>
            </div>
            
            <button 
              type="submit" 
              className="btn btn-primary btn-block btn-lg"
              disabled={verifyOtpMutation.isPending}
            >
              {verifyOtpMutation.isPending ? 'در حال بررسی...' : 'تایید و ورود به پنل'}
            </button>

            <button 
              type="button" 
              className="btn btn-ghost btn-block"
              onClick={() => { setStep(1); setOtp(''); setErrorMsg(''); }}
            >
              <ArrowRight size={16} /> اصلاح شماره موبایل
            </button>
          </form>
        )}

        {step === 1 && (
          <div className="auth-footer" style={{ marginTop: '2rem', borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem' }}>
            <p style={{ marginBottom: '0.5rem' }}>مشتری هستید؟</p>
            <Link href="/login" className="btn btn-outline btn-block">
              ورود مشتریان
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
