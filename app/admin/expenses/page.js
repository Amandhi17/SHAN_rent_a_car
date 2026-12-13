import { requireAdmin, todayLK } from '@/lib/admin';
import { listAll } from '@/lib/store';
import { PageHead } from '@/components/admin/ui';
import ExpensesAdmin from '@/components/admin/ExpensesAdmin';

export const metadata = { title: 'Expenses' };

export default async function ExpensesPage() {
  await requireAdmin();
  const expenses = await listAll('expenses').catch(() => []);
  return (
    <>
      <PageHead title="Expenses" sub="Add what the business spends — fuel, repairs, insurance, salaries and more. The Income report uses these to show your actual income." />
      <ExpensesAdmin initial={expenses} today={todayLK()} />
    </>
  );
}
