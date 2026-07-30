import { Metadata } from 'next';
import AdminClient from './AdminClient';

export const metadata: Metadata = {
  title: 'پنل مدیریت کل | بیوتی‌هاب',
};

export default function AdminPage() {
  return <AdminClient />;
}
