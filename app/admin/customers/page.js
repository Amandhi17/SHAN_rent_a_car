import { requireAdmin, loadAdminData, customerProfiles } from '@/lib/admin';
import { PageHead } from '@/components/admin/ui';
import CustomersAdmin from '@/components/admin/CustomersAdmin';

export const metadata = { title: 'Customers' };

export default async function CustomersPage() {
  await requireAdmin();
  const { bookings, today } = await loadAdminData();
  const people = customerProfiles(bookings, today);
  return (
    <>
      <PageHead title="Customers" sub="Everyone who has booked, with their history and spend." />
      <CustomersAdmin people={people} today={today} />
    </>
  );
}
