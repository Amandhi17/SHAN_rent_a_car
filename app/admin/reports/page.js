import { requireAdmin, loadAdminData, statusOf } from '@/lib/admin';
import { listAll } from '@/lib/store';
import { bookingIncome, incomeDay } from '@/lib/finance';
import { PageHead } from '@/components/admin/ui';
import ReportsAdmin from '@/components/admin/ReportsAdmin';

export const metadata = { title: 'Income report' };

export default async function ReportsPage() {
  await requireAdmin();
  const [{ bookings, today }, expenses] = await Promise.all([loadAdminData(), listAll('expenses').catch(() => [])]);
  // only what the report needs: when the money came in, how much, and for which car
  const income = bookings
    .filter((b) => statusOf(b) !== 'cancelled')
    .map((b) => ({ day: incomeDay(b), amount: bookingIncome({ ...b, status: statusOf(b) }), car: b.carName || b.car || 'Other' }))
    .filter((x) => x.day);
  const costs = expenses.map((x) => ({ day: x.date, amount: Number(x.amount) || 0, category: x.category, car: x.carName || '' }));
  return (
    <>
      <PageHead title="Income report" sub="Money in from bookings, money out from expenses, and what is left — your actual income." />
      <ReportsAdmin income={income} expenses={costs} today={today} />
    </>
  );
}
