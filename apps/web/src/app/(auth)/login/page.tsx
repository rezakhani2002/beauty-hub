import { Metadata } from 'next';
import LoginClient from './LoginClient';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'ورود | بیوتی‌هاب',
  description: 'ورود به حساب کاربری بیوتی‌هاب با شماره موبایل',
};

export default function LoginPage() {
  return (
    <div className="auth-page">
      <div className="auth-form-section">
        <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>در حال بارگذاری...</div>}>
          <LoginClient />
        </Suspense>
      </div>
      <div className="auth-visual-section">
        <div className="auth-visual-bg"></div>
        <div className="auth-visual-content">
          <h2>تجربه‌ای نوین از زیبایی و مراقبت</h2>
          <p>رزرو آنلاین، مدیریت هوشمند و دسترسی سریع به بهترین سالن‌ها و کلینیک‌ها</p>
        </div>
      </div>
    </div>
  );
}
