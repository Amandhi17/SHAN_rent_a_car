import { requireAdmin, loadAdminData, customerProfiles, addDays } from '@/lib/admin';
import { niceWhen, timeAgo } from '@/lib/format';
import { normalizePhone } from '@/lib/phone';
import { PageHead } from '@/components/admin/ui';
import MessagesAdmin from '@/components/admin/MessagesAdmin';

export const metadata = { title: 'Messages' };

export default async function MessagesPage() {
  await requireAdmin();
  const { enquiries, bookings, cars, today } = await loadAdminData();
  const people = Object.fromEntries(customerProfiles(bookings, [], today).map((p) => [p.key, p]));
  const now = Date.now();
  const rows = enquiries
    .map((e) => {
      const p = people[normalizePhone(e.phone)];
      return {
        ...e,
        status: e.status === 'done' ? 'done' : 'new',
        when: niceWhen(e.createdAt),
        ago: timeAgo(e.createdAt, now),
        customer: p ? { bookings: p.bookings, spent: p.spent, lastCar: p.lastCar } : null,
      };
    })
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  // numbers for the cards (worked out here so they use Sri Lanka time)
  const weekAgo = addDays(today, -6);
  const lk = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10);
  const replied = enquiries.filter((e) => e.repliedAt && e.createdAt);
  const avgMin = replied.length ? Math.round(replied.reduce((s, e) => s + (new Date(e.repliedAt) - new Date(e.createdAt)) / 60000, 0) / replied.length) : null;
  const stats = {
    week: enquiries.filter((e) => e.createdAt && lk(e.createdAt) >= weekAgo).length,
    avgReply: avgMin == null ? '—' : avgMin < 60 ? `${Math.max(1, avgMin)} min` : avgMin < 1440 ? `${Math.round(avgMin / 60)} h` : `${Math.round(avgMin / 1440)} days`,
    fromPrice: cars.length ? Math.min(...cars.map((c) => c.daily)) : 0,
  };
  return (
    <>
      <PageHead title="Messages" sub="Messages from the Contact page. Reply on WhatsApp with ready-made answers, or turn them into a booking." />
      <MessagesAdmin initial={rows} stats={stats} />
    </>
  );
}
