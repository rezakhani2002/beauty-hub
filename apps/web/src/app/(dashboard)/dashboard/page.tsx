import { Metadata } from 'next';
import DashboardClient from './DashboardClient';

export const metadata: Metadata = {
  title: 'تقویم و نوبت‌ها | بیوتی‌هاب',
};

export default function DashboardPage() {
  return <DashboardClient />;
}
