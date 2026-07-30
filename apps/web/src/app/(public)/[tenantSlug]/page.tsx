import { Metadata } from 'next';
import TenantProfileClient from './TenantProfileClient';

export async function generateMetadata({ params }: { params: Promise<{ tenantSlug: string }> }): Promise<Metadata> {
  const { tenantSlug } = await params;
  return {
    title: `${tenantSlug} | بیوتی‌هاب`,
    description: `رزرو آنلاین نوبت و مشاهده خدمات ${tenantSlug} در پلتفرم بیوتی‌هاب`,
  };
}

export default async function TenantProfilePage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  
  return (
    <div className="tenant-profile-page">
      <TenantProfileClient tenantSlug={tenantSlug} />
    </div>
  );
}
