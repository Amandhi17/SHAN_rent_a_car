import { requireAdmin, loadAdminData, statusOf } from '@/lib/admin';
import { niceWhen } from '@/lib/format';
import { extrasList } from '@/lib/site';
import { PageHead } from '@/components/admin/ui';
import BookingsAdmin from '@/components/admin/BookingsAdmin';
import { waCloudEnabled } from '@/lib/waCloud';

export const metadata = { title: 'Bookings' };

export default async function BookingsPage({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const { bookings, cars, today } = await loadAdminData();
  const label = Object.fromEntries(extrasList.map((e) => [e.id, e.label]));
  // prepare the rows on the server (dates in Sri Lanka time)
  const rows = bookings.map((b) => ({
    ...b,
    status: statusOf(b),
    when: niceWhen(b.createdAt),
    extraLabels: (b.extras || []).map((x) => label[x] || x),
  }));
  const carList = cars.map((c) => ({ slug: c.slug, name: c.name, type: c.type, transmission: c.transmission, fuel: c.fuel, seats: c.seats, daily: c.daily, kmPerDay: c.kmPerDay, extraKm: c.extraKm, deposit: c.deposit, driverOnly: c.driverOnly, hidden: c.hidden, image: c.images[0] }));
  return (
    <>
      <PageHead title="Bookings" sub="Booking requests from the website and bookings you add yourself. Confirm, mark as returned, or cancel." />
      <BookingsAdmin waApi={waCloudEnabled()} initial={rows} cars={carList} today={today} startStatus={sp.status || 'all'} startQuery={sp.q || ''} prefill={sp.new === '1' ? { name: String(sp.name || '').slice(0, 80), phone: String(sp.phone || '').slice(0, 30), notes: String(sp.notes || '').slice(0, 500) } : null} />
    </>
  );
}
