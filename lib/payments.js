// Payments for bookings: every amount the customer pays is saved on its own, with the day it
// was paid. Income = what was actually paid, on the day it was paid (refunds take it back).
// Safe in the browser and on the server.

const lkDay = (iso) => {
  const t = Date.parse(iso || '');
  return Number.isNaN(t) ? '' : new Date(t + 330 * 60000).toISOString().slice(0, 10);
};

export const PAY_KINDS = { advance: 'Advance', full: 'Full payment', refund: 'Refund' };

// Total to pay: the rental plus any extra km / other charges added at the end.
export const chargesOf = (b) => (Number(b.total) || 0) + (Number(b.extraCharges) || 0);

// The booking's payments. Bookings saved before payments existed only had an "advance" amount
// and a "paid in full" flag, so those are turned into payments here.
export function paymentsOf(b) {
  if (Array.isArray(b.payments)) return b.payments;
  const st = b.status || 'pending';
  if (st === 'cancelled') return [];
  const out = [];
  const charges = chargesOf(b);
  const adv = Math.min(charges, Math.max(0, Math.round(Number(b.advance) || 0)));
  if (adv > 0) out.push({ id: 'old-advance', kind: 'advance', amount: adv, method: 'Cash', date: lkDay(b.advanceAt) || lkDay(b.createdAt) || b.from, note: '' });
  if (st === 'completed' || b.paidInFull) {
    const rest = charges - adv;
    if (rest > 0) out.push({ id: 'old-full', kind: 'full', amount: rest, method: 'Cash', date: lkDay(b.paidAt) || b.to || b.from, note: '' });
  }
  return out;
}

export const signed = (p) => (p.kind === 'refund' ? -1 : 1) * (Number(p.amount) || 0);
export const paidOf = (b) => paymentsOf(b).reduce((s, p) => s + signed(p), 0);
export const balanceOf = (b) => ((b.status || 'pending') === 'cancelled' ? 0 : Math.max(0, chargesOf(b) - paidOf(b)));
export const payState = (b) => (paidOf(b) <= 0 ? 'unpaid' : balanceOf(b) > 0 ? 'partial' : 'paid');

// The fields kept in step with the payments (older screens and messages read these).
export function paymentFields(b, payments) {
  const paid = payments.reduce((s, p) => s + signed(p), 0);
  const total = Number(b.total) || 0;
  const full = paid > 0 && paid >= chargesOf(b);
  return {
    payments,
    advance: Math.max(0, Math.min(total, paid)),
    paidInFull: full,
    paidAt: full ? (b.paidAt && b.paidInFull ? b.paidAt : new Date().toISOString()) : '',
  };
}
