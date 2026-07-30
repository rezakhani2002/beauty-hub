import { Metadata } from 'next';
import MyAppointmentsClient from './MyAppointmentsClient';

export const metadata: Metadata = {
  title: 'نوبت‌های من | بیوتی‌هاب',
  description: 'مشاهده و مدیریت نوبت‌های آنلاین شما در بیوتی‌هاب',
};

export default function MyAppointmentsPage() {
  return <MyAppointmentsClient />;
}
