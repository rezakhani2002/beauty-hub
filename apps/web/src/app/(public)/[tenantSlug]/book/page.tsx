import { Metadata } from 'next';
import BookingWizardClient from './BookingWizardClient';

export async function generateMetadata({ params }: { params: Promise<{ tenantSlug: string }> }): Promise<Metadata> {
  const { tenantSlug } = await params;
  return {
    title: `رزرو نوبت | ${tenantSlug} | بیوتی‌هاب`,
    description: `رزرو آنلاین نوبت خدمات زیبایی در ${tenantSlug}`,
  };
}

export default async function BookingPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  
  return (
    <div className="booking-page">
      <BookingWizardClient tenantSlug={tenantSlug} />
    </div>
  );
}
