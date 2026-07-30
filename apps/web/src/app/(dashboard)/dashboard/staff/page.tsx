import { Metadata } from 'next';
import StaffClient from './StaffClient';

export const metadata: Metadata = {
  title: 'مدیریت پرسنل | بیوتی‌هاب',
};

export default function StaffPage() {
  return <StaffClient />;
}
