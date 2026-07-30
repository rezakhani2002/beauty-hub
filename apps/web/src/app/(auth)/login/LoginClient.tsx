'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Phone, Lock, AlertCircle, ArrowRight, Sparkles, User, Briefcase, Home } from 'lucide-react';
import Link from 'next/link';
import { UserRole } from '@beautyhub/shared';

const toEnglishDigits = (str: string) => {
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabic = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return str.replace(/[۰-۹]/g, w => persian.indexOf(w).toString())
            .replace(/[٠-٩]/g, w => arabic.indexOf(w).toString());
};

export default function LoginClient() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Step 1: enter phone, Step 2: enter OTP, Step 3: enter name (new users only)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  // loginMode kept for backward compat but /login is now CLIENT-only; STAFF goes to /staff/login
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<'FEMALE' | 'MALE'>('FEMALE');
  const [errorMsg, setErrorMsg] = useState('');
  // Store tokens temporarily while waiting for name
  const [pendingAuth, setPendingAuth] = useState<{ accessToken: string; refreshToken: string; user: any } | null>(null);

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

      // If new user (no firstName), collect name first
      if (!user.firstName) {
        setPendingAuth({ accessToken, refreshToken, user });
        setStep(3);
      } else {
        login(accessToken, refreshToken, user);
        
        // Dynamic redirection based on role
        if (searchParams.get('redirect')) {
          router.push(searchParams.get('redirect') as string);
        } else if (user.role === UserRole.CLIENT) {
          router.push('/my-appointments');
        } else {
          router.push('/dashboard');
        }
      }
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'کد وارد شده صحیح نیست');
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string; gender: string }) => {
      const res = await apiClient.patch('/auth/me', data, {
        headers: { Authorization: `Bearer ${pendingAuth?.accessToken}` },
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (!pendingAuth) return;
      // Merge the updated user back and log in
      const updatedUser = data.data;
      login(pendingAuth.accessToken, pendingAuth.refreshToken, updatedUser);

      // Role-aware redirect: explicit ?redirect= takes priority,
      // otherwise clients go to their appointments, staff go to dashboard
      if (searchParams.get('redirect')) {
        router.push(searchParams.get('redirect') as string);
      } else if (updatedUser.role === UserRole.CLIENT) {
        router.push('/my-appointments');
      } else {
        router.push('/dashboard');
      }
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'خطا در ذخیره اطلاعات');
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

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !gender) {
      setErrorMsg('نام، نام خانوادگی و جنسیت الزامی است');
      return;
    }
    updateProfileMutation.mutate({ firstName: firstName.trim(), lastName: lastName.trim(), gender });
  };

  return (
    <div className="auth-container">
      <div className="auth-card card" style={{ position: 'relative' }}>
        <Link href="/" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', color: 'var(--color-text-tertiary)' }}>
          <Home size={20} />
        </Link>
        <div className="auth-header">
          <Image src="/logo.png" alt="BeautyHub Logo" width={100} height={100} style={{ margin: '0 auto', display: 'block' }} />
          <h1 style={{ marginTop: '0.5rem' }}>ورود به بیوتی‌هاب</h1>
          <p>
            {step === 1 && 'برای ورود یا ثبت‌نام شماره موبایل خود را وارد کنید.'}
            {step === 2 && 'کد تایید پیامک شده را وارد کنید.'}
            {step === 3 && 'خوش آمدید! لطفاً نام خود را وارد کنید.'}
          </p>
        </div>

        {/* Step indicator */}
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginBottom: '1.5rem' }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{
              width: s === 3 ? 8 : 28,
              height: 6,
              borderRadius: 4,
              background: step >= s ? 'var(--color-primary-500)' : 'var(--color-neutral-200)',
              transition: 'background 0.3s, width 0.3s',
            }} />
          ))}
        </div>

        {errorMsg && (
          <div className="form-error" style={{ padding: '12px', backgroundColor: 'var(--color-error-100)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
            <AlertCircle size={18} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Phone */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="auth-form">
            {/* Staff notice */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'var(--color-primary-50)',
              border: '1px solid var(--color-primary-100)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 14px',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
              color: 'var(--color-primary-700)',
            }}>
              <Briefcase size={16} style={{ flexShrink: 0 }} />
              <span>پرسنل یا مدیر سالن هستید؟ </span>
              <Link href="/staff/login" style={{ color: 'var(--color-primary-600)', fontWeight: 'bold', textDecoration: 'underline' }}>
                از اینجا وارد شوید
              </Link>
            </div>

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
              {sendOtpMutation.isPending ? 'در حال ارسال...' : 'دریافت کد تایید'}
            </button>
          </form>
        )}

        {/* Step 2: OTP */}
        {step === 2 && (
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
              {verifyOtpMutation.isPending ? 'در حال بررسی...' : 'تایید و ورود'}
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

        {/* Step 3: Name (new users only) */}
        {step === 3 && (
          <form onSubmit={handleSaveName} className="auth-form">
            <div style={{
              background: 'linear-gradient(135deg, rgba(233,30,140,0.06), rgba(240,98,146,0.08))',
              border: '1px solid rgba(233,30,140,0.15)',
              borderRadius: 'var(--radius-xl)',
              padding: '1rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.9rem',
              color: 'var(--color-neutral-700)',
            }}>
              <User size={18} style={{ color: 'var(--color-primary-500)', flexShrink: 0 }} />
              برای ثبت نوبت، نام شما نیاز است تا سالن بداند نوبت برای کیست.
            </div>

            <div className="form-group">
              <label className="form-label">نام</label>
              <div className="form-input-wrapper">
                <input
                  type="text"
                  placeholder="مثلاً: سارا"
                  className="form-input"
                  value={firstName}
                  onChange={(e) => { setErrorMsg(''); setFirstName(e.target.value); }}
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">نام خانوادگی</label>
              <div className="form-input-wrapper">
                <input
                  type="text"
                  placeholder="مثلاً: احمدی"
                  className="form-input"
                  value={lastName}
                  onChange={(e) => { setErrorMsg(''); setLastName(e.target.value); }}
                />
              </div>
            </div>

            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">جنسیت</label>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="gender" 
                    value="FEMALE" 
                    checked={gender === 'FEMALE'} 
                    onChange={() => setGender('FEMALE')} 
                  />
                  <span>خانم</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="gender" 
                    value="MALE" 
                    checked={gender === 'MALE'} 
                    onChange={() => setGender('MALE')} 
                  />
                  <span>آقا</span>
                </label>
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary btn-block btn-lg"
              disabled={updateProfileMutation.isPending}
            >
              {updateProfileMutation.isPending ? 'در حال ذخیره...' : 'ورود به بیوتی‌هاب ✓'}
            </button>
          </form>
        )}

        {step === 1 && (
          <div className="auth-footer">
            <p>صاحب کسب‌وکار هستید؟</p>
            <Link href="/register" className="btn btn-ghost btn-block" style={{ color: 'var(--color-primary-600)' }}>
              <Sparkles size={16} /> ثبت سالن یا کلینیک جدید
            </Link>
          </div>
        )}
        {step === 2 && (
          <div className="auth-footer" style={{ textAlign: 'center' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>پرسنل یا مدیر سالن هستید؟ <Link href="/staff/login" style={{ color: 'var(--color-primary-600)', fontWeight: 'bold' }}>ورود پرسنل</Link></p>
          </div>
        )}
      </div>
    </div>
  );
}
