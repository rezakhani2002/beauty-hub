import { Metadata } from 'next';
import RegisterClient from './RegisterClient';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'ثبت کسب‌وکار | بیوتی‌هاب',
  description: 'ثبت سالن زیبایی یا کلینیک در پلتفرم جامع بیوتی‌هاب',
};

export default function RegisterPage() {
  return (
    <div className="auth-page">
      <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>در حال بارگذاری...</div>}>
        <RegisterClient />
      </Suspense>
    </div>
  );
}
