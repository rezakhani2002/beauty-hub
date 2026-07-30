import { Metadata } from 'next';
import ServicesClient from './ServicesClient';

export const metadata: Metadata = {
  title: 'مدیریت خدمات | بیوتی‌هاب',
};

export default function ServicesPage() {
  return <ServicesClient />;
}
