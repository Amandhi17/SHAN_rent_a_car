import { requireAdmin, loadAdminData } from '@/lib/admin';
import { dbEnabled } from '@/lib/db';
import { PageHead, Card } from '@/components/admin/ui';
import PricingAdmin, { ChargeRates } from '@/components/admin/PricingAdmin';
import { getRates } from '@/lib/rates';

export const metadata = { title: 'Pricing' };

export default async function PricingPage() {
  await requireAdmin();
  const { cars } = await loadAdminData();
  return (
    <>
      <PageHead title="Pricing" sub="Change the daily rate and mileage for each car, and the rates for extra charges." />
      <PricingAdmin cars={cars} canSave={dbEnabled} />
      <ChargeRates initial={await getRates()} canSave />
    </>
  );
}
