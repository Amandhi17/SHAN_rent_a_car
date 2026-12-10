import { requireAdmin, loadAdminData, customerProfiles } from '@/lib/admin';
import { niceWhen } from '@/lib/format';
import { PageHead } from '@/components/admin/ui';
import CustomersAdmin from '@/components/admin/CustomersAdmin';

export const metadata = { title: 'Customers' };

export default async function CustomersPage() {
  await requireAdmin();
  const { bookings, enquiries, today } = await loadAdminData();
  const people = customerProfiles(bookings, enquiries, today).map((p) => ({
    ...p,
    messages: p.messages.map((m) => ({ ...m, when: niceWhen(m.at) })), // Sri Lanka time, prepared on the server
  }));
  return (
    <>
      <PageHead title="Customers" sub="Everyone who has booked or sent a message, with their history and spend." />
      <CustomersAdmin people={people} today={today} />
    </>
  );
}
