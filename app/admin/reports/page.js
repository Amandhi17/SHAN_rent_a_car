import { requireAdmin, loadAdminData, statusOf } from '@/lib/admin';
import { listAll } from '@/lib/store';
import { expenseType } from '@/lib/finance';
import { paymentsOf, signed, balanceOf } from '@/lib/payments';
import { PageHead } from '@/components/admin/ui';
import ReportsAdmin from '@/components/admin/ReportsAdmin';

export const metadata = { title: 'Income Report' };

export default async function ReportsPage() {
  await requireAdmin();
  const [{ bookings, today }, expenses] = await Promise.all([loadAdminData(), listAll('expenses').catch(() => [])]);
  // only what the report needs: each payment's day, amount (refunds are minus) and car
  const income = bookings.flatMap((b) => paymentsOf({ ...b, status: statusOf(b) }).map((p) => ({ day: String(p.date || ''), amount: signed(p), car: b.carName || b.car || 'Other' }))).filter((x) => x.day);
  // money customers still have to pay (confirmed and returned bookings)
  const toCollect = bookings.filter((b) => ['confirmed', 'completed'].includes(statusOf(b))).reduce((s, b) => s + balanceOf({ ...b, status: statusOf(b) }), 0);
  const toCollectCount = bookings.filter((b) => ['confirmed', 'completed'].includes(statusOf(b)) && balanceOf({ ...b, status: statusOf(b) }) > 0).length;
  const costs = expenses.map((x) => ({ day: x.date, amount: Number(x.amount) || 0, type: expenseType(x) }));
  return (
    <>
      <PageHead title="Income Report" sub="Money in from bookings, money out from expenses, and what is left — your actual income." />
      <ReportsAdmin income={income} expenses={costs} today={today} toCollect={toCollect} toCollectCount={toCollectCount} />
    </>
  );
}
