import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { isLoggedIn } from '@/lib/auth';
import { list, update } from '@/lib/store';
import { CHARGE_TYPES, chargeItems, extrasTotal } from '@/lib/charges';
import { paidOf, paymentsOf, paymentFields } from '@/lib/payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const lkr = (n) => 'Rs. ' + Math.round(n).toLocaleString('en-US');

async function findBooking(id) {
  return (await list('bookings')).find((x) => x.id === String(id || '')) || null;
}

// Saves a new list of extra charges and keeps the totals and payment fields in step.
function withItems(b, items) {
  const pays = paymentsOf(b); // taken before the total changes (older bookings)
  const next = { ...b, extraItems: items, extraCharges: extrasTotal(items) };
  return { extraItems: items, extraCharges: next.extraCharges, ...paymentFields(next, pays), updatedAt: new Date().toISOString() };
}

// Add an extra charge: { id, type, qty, rate, amount, label, note }
export async function POST(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const body = await req.json().catch(() => ({}));
  const b = await findBooking(body.id);
  if (!b) return fail('Booking not found.', 404);
  if (b.status === 'cancelled') return fail('This booking is cancelled.');
  const t = CHARGE_TYPES[body.type];
  if (!t) return fail('Please choose the type of charge.');
  const [name, unit] = t;
  let qty = 1, rate, amount;
  if (unit) {
    qty = Math.round(Number(body.qty) || 0);
    rate = Math.round(Number(body.rate) || 0);
    if (qty < 1 || qty > 100000) return fail(`Please enter the number of ${unit}s.`);
    if (rate < 1 || rate > 1000000) return fail(`Please enter the rate per ${unit}.`);
    amount = qty * rate;
  } else {
    amount = Math.round(Number(body.amount) || 0);
    rate = amount;
  }
  if (amount < 1) return fail('Please enter the amount.');
  if (amount > 10000000) return fail('That amount looks too large. Please check it.');
  const label = body.type === 'other' ? String(body.label || '').trim().replace(/\s+/g, ' ').slice(0, 60) : name;
  if (!label) return fail('Please type what the charge is for.');
  const note = String(body.note || '').trim().replace(/\s+/g, ' ').slice(0, 120);
  const item = { id: 'CHG-' + crypto.randomBytes(4).toString('hex').toUpperCase(), type: body.type, label, qty, unit, rate, amount, note, createdAt: new Date().toISOString() };
  const row = await update('bookings', b.id, withItems(b, [...chargeItems(b), item]));
  return NextResponse.json({ charge: item, booking: row });
}

// Remove an extra charge added by mistake: { id, chargeId }
export async function DELETE(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const body = await req.json().catch(() => ({}));
  const b = await findBooking(body.id);
  if (!b) return fail('Booking not found.', 404);
  const items = chargeItems(b);
  if (!items.some((x) => x.id === body.chargeId)) return fail('Charge not found.', 404);
  const left = items.filter((x) => x.id !== body.chargeId);
  const newTotal = (Number(b.total) || 0) + extrasTotal(left);
  if (paidOf(b) > newTotal) return fail(`The customer has already paid ${lkr(paidOf(b))}, more than the new total (${lkr(newTotal)}). Remove or refund a payment first.`);
  const row = await update('bookings', b.id, withItems(b, left));
  return NextResponse.json({ booking: row });
}
