// Money in and money out, shared by the Expenses page, the Income report and the dashboard.
// Safe in the browser and on the server.

export const EXPENSE_CATEGORIES = [
  ['fuel', 'Fuel'],
  ['service', 'Service & repairs'],
  ['parts', 'Tyres & parts'],
  ['wash', 'Cleaning & washing'],
  ['insurance', 'Insurance'],
  ['licence', 'Licence & tax'],
  ['lease', 'Lease / loan'],
  ['salary', 'Salaries & drivers'],
  ['rent', 'Rent & office'],
  ['bills', 'Bills (power, water, phone)'],
  ['ads', 'Advertising'],
  ['other', 'Other'],
];
export const CATEGORY_LABEL = Object.fromEntries(EXPENSE_CATEGORIES);
export const PAY_METHODS = ['Cash', 'Bank transfer', 'Card'];

// Money received from a booking: the advance while it is pending/confirmed, the full amount
// (plus extra km / other charges from the final invoice) once it is paid in full or returned.
export function bookingIncome(b) {
  const st = b.status || 'pending';
  if (st === 'cancelled') return 0;
  const total = Number(b.total) || 0;
  if (st === 'completed' || b.paidInFull) return total + (Number(b.extraCharges) || 0);
  return Math.max(0, Math.min(Number(b.advance) || 0, total));
}

// Income is counted on the booking's pick-up date (the same rule as the dashboard).
export const incomeDay = (b) => String(b.from || '').slice(0, 10);
