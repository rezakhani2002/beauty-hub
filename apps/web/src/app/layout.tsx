import type { Metadata } from 'next';
import '@/styles/globals.css';
import '@/styles/components/buttons.css';
import '@/styles/components/forms.css';
import '@/styles/components/cards.css';
import '@/styles/pages/search.css';
import '@/styles/pages/tenant-profile.css';
import '@/styles/pages/booking-wizard.css';
import '@/styles/pages/auth.css';
import '@/styles/pages/dashboard.css';

export const metadata: Metadata = {
  title: 'بیوتی‌هاب | رزرو آنلاین سالن زیبایی و کلینیک',
  description:
    'بیوتی‌هاب — پلتفرم جامع مدیریت و رزرو آنلاین نوبت برای سالن‌های زیبایی و کلینیک‌های پوست و مو. جستجو، مقایسه و رزرو آنلاین نوبت در نزدیک‌ترین سالن‌ها.',
  keywords: [
    'رزرو نوبت آنلاین',
    'سالن زیبایی',
    'کلینیک پوست و مو',
    'بیوتی هاب',
    'آرایشگاه',
    'نوبت‌دهی',
  ],
};

import QueryProvider from '@/contexts/QueryProvider';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import Header from '@/components/layout/Header';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#e14d73" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body suppressHydrationWarning>
        <QueryProvider>
          <AuthProvider>
            <ToastProvider>
              <Header />
              {children}
            </ToastProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
