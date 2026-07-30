import ClientsClient from './ClientsClient';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'مدیریت مشتریان | بیوتی‌هاب',
};

export default function ClientsPage() {
  return <ClientsClient />;
}
