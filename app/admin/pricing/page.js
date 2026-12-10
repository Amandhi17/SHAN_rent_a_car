import { requireAdmin, loadAdminData } from '@/lib/admin';
import { dbEnabled } from '@/lib/db';
import { PageHead, Card } from '@/components/admin/ui';
import PricingAdmin from '@/components/admin/PricingAdmin';

export const metadata = { title: 'Pricing' };

export default async function PricingPage() {
  await requireAdmin();
  const { cars } = await loadAdminData();
  return (
    <>
      <PageHead title="Pricing" sub="Change daily rates and mileage for each car, or change many prices at once." />
      <PricingAdmin cars={cars} canSave={dbEnabled} />
    </>
  );
}
