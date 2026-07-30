import { Metadata } from 'next';
import FinancesClient from './FinancesClient';

export const metadata: Metadata = {
  title: 'گزارش مالی | BeautyHub',
  description: 'گزارش‌های مالی و آماری در BeautyHub',
};

export default function FinancesPage() {
  return <FinancesClient />;
}
