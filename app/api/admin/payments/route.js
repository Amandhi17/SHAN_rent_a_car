import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { isLoggedIn } from '@/lib/auth';
import { list, update } from '@/lib/store';
import { todayLK } from '@/lib/admin';
import { getCars } from '@/lib/carsRepo';
import { makeInvoice } from '@/lib/invoices';
import { chargesOf, paidOf, paymentsOf, paymentFields } from '@/lib/payments';
import { PAY_METHODS } from '@/lib/finance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const lkr = (n) => 'Rs. ' + Math.round(n).toLocaleString('en-US');
const newId = () => 'PAY-' + crypto.randomBytes(4).toString('hex').toUpperCase();

async function findBooking(id) {
  return (await list('bookings')).find((x) => x.id === String(id || '')) || null;
}

// Add a payment: { id, kind: 'advance' | 'full' | 'refund', amount, method, date, note,
//                  extraKm, otherLabel, otherAmount (full only), invoice: true/false }
export async function POST(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const body = await req.json().catch(() => ({}));
  const b = await findBooking(body.id);
  if (!b) return fail('Booking not found.', 404);
  const kind = ['advance', 'full', 'refund'].includes(body.kind) ? body.kind : '';
  if (!kind) return fail('Please choose the payment type.');
  if (b.status === 'cancelled') return fail('This booking is cancelled.');

  const date = String(body.date || todayLK());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z')) || date > todayLK() || date < '2015-01-01') return fail('Please check the payment date.');
  const method = PAY_METHODS.includes(body.method) ? body.method : 'Cash';
  const note = String(body.note || '').trim().replace(/\s+/g, ' ').slice(0, 200);

  const patch = {};
  let booking = b;
  // extra km / other charges are added with the full payment
  if (kind === 'full') {
    const km = Math.max(0, Math.round(Number(body.extraKm) || 0));
    const other = Math.max(0, Math.round(Number(body.otherAmount) || 0));
    if (km > 100000 || other > 10000000) return fail('Please check the extra charges.');
    if (km || other) {
      const car = (await getCars({ includeHidden: true }).catch(() => [])).find((c) => c.slug === b.car);
      const rate = Math.max(0, Math.round(Number(car?.extraKm) || 0));
      // older bookings may have extra charges without the breakdown
      const prev = b.charges || (Number(b.extraCharges) > 0 ? { otherLabel: 'Extra charges', otherAmount: Number(b.extraCharges) } : {});
      const charges = {
        extraKm: (Number(prev.extraKm) || 0) + km,
        extraKmRate: rate || Number(prev.extraKmRate) || 0,
        otherLabel: other ? String(body.otherLabel || '').trim().slice(0, 60) || 'Other charges' : prev.otherLabel || '',
        otherAmount: (Number(prev.otherAmount) || 0) + other,
      };
      patch.charges = charges;
      patch.extraCharges = charges.extraKm * charges.extraKmRate + charges.otherAmount;
      booking = { ...b, ...patch };
    }
  }

  const paid = paidOf(booking);
  const due = Math.max(0, chargesOf(booking) - paid);
  let amount = Math.round(Number(String(body.amount ?? '').replace(/[,\s]/g, '')) || 0);
  if (kind === 'full') amount = due;
  if (kind === 'full' && amount <= 0) return fail('This booking is already fully paid.');
  if (kind === 'advance') {
    if (amount < 1) return fail('Please enter the amount paid.');
    if (amount > due) return fail(`That is more than the balance to pay (${lkr(due)}).`);
  }
  if (kind === 'refund') {
    if (amount < 1) return fail('Please enter the refund amount.');
    if (amount > paid) return fail(`The refund can't be more than what was paid (${lkr(paid)}).`);
  }

  const payment = { id: newId(), kind: kind === 'advance' && amount === due ? 'full' : kind, amount, method, date, note, createdAt: new Date().toISOString() };
  const payments = [...paymentsOf(booking), payment];
  Object.assign(patch, paymentFields(booking, payments), { updatedAt: new Date().toISOString() });
  booking = { ...booking, ...patch };

  // optional invoice for this payment
  let invoice = null;
  if (body.invoice && kind !== 'refund') {
    const r = await makeInvoice(booking, booking.paidInFull ? 'final' : 'advance', method);
    if (!r.error) { invoice = r.invoice; patch.invoices = r.invoices; }
  }
  const row = await update('bookings', b.id, patch);
  return NextResponse.json({ payment, invoice, booking: row });
}

// Undo a payment added by mistake: { id, paymentId }
export async function DELETE(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const body = await req.json().catch(() => ({}));
  const b = await findBooking(body.id);
  if (!b) return fail('Booking not found.', 404);
  const all = paymentsOf(b);
  if (!all.some((p) => p.id === body.paymentId)) return fail('Payment not found.', 404);
  const payments = all.filter((p) => p.id !== body.paymentId);
  if (payments.reduce((s, p) => s + (p.kind === 'refund' ? -1 : 1) * p.amount, 0) < 0) return fail('Undo the refund first.');
  const row = await update('bookings', b.id, { ...paymentFields(b, payments), updatedAt: new Date().toISOString() });
  return NextResponse.json({ booking: row });
}
