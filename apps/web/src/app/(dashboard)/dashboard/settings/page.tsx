import { Metadata } from 'next';
import SettingsClient from './SettingsClient';

export const metadata: Metadata = {
  title: 'تنظیمات کسب‌وکار | BeautyHub',
  description: 'تنظیمات پروفایل و کسب‌وکار در BeautyHub',
};

export default function SettingsPage() {
  return <SettingsClient />;
}
