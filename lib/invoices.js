// Invoices for bookings (server only).
// Each invoice is saved inside its booking (booking.invoices) and has:
//  - a number: INV-YYMM-0001 (counts up for the whole business, never reused)
//  - a secret token for the customer's PDF link: /invoice/<token>
// Types: "advance" (the advance the customer paid) and "final" (full payment, with any
// extra km or other charges at the end of the rental).
import crypto from 'crypto';
import { dbEnabled, getDb } from './db';
import { list } from './store';
import { chargesOf, paidOf, paymentsOf } from './payments';

const lkDate = (d = new Date()) => new Date(d.getTime() + 330 * 60000);

async function nextNumber() {
  if (dbEnabled) {
    const db = await getDb();
    const res = await db.collection('settings').findOneAndUpdate({ _id: 'invoice-counter' }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' });
    return res?.n || 1;
  }
  // no database (local demo): one more than the highest number used so far
  const all = (await list('bookings')).flatMap((b) => b.invoices || []);
  return all.reduce((m, i) => Math.max(m, Number(String(i.no).split('-').pop()) || 0), 0) + 1;
}

export async function invoiceNumber() {
  const n = await nextNumber();
  const ym = lkDate().toISOString().slice(2, 7).replace('-', '');
  return `INV-${ym}-${String(n).padStart(4, '0')}`;
}

export const invoiceToken = () => crypto.randomBytes(18).toString('base64url');

// The booking and invoice for a customer's link, or null.
export async function findByToken(token) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(String(token || ''))) return null;
  for (const b of await list('bookings')) {
    const inv = (b.invoices || []).find((i) => i.token === token);
    if (inv) return { booking: b, invoice: inv };
  }
  return null;
}

// Works out the amounts for a new invoice from the booking's payments. Returns the invoice
// fields, or { error }.
//  - advance: the customer has paid part of the total
//  - final:   the customer has paid everything (with any extra km / other charges)
export function invoiceAmounts(b, type) {
  const rental = Math.round(Number(b.total) || 0);
  const days = Number(b.days) || 0;
  const daily = days ? Math.round(rental / days) : rental;
  const ex = b.charges || {};
  const extraKm = Math.max(0, Math.round(Number(ex.extraKm) || 0));
  const extraKmRate = Math.max(0, Math.round(Number(ex.extraKmRate) || 0));
  const extraKmAmount = extraKm * extraKmRate;
  const otherAmount = Math.max(0, Math.round(Number(ex.otherAmount) || 0));
  const otherLabel = otherAmount ? String(ex.otherLabel || 'Other charges') : '';
  const grandTotal = chargesOf(b);
  const pays = paymentsOf(b);
  const paid = paidOf(b);
  const extras = { rental, days, daily, extraKm, extraKmRate, extraKmAmount, otherLabel, otherAmount, grandTotal };
  if (type === 'advance') {
    if (paid <= 0) return { error: 'Add the advance payment first (Pay button), then make the advance invoice.' };
    if (paid >= grandTotal) return { error: 'This booking is fully paid — make the final invoice instead.' };
    return { ...extras, previouslyPaid: 0, received: paid, balance: grandTotal - paid };
  }
  if (paid <= 0 || paid < grandTotal) return { error: 'The final invoice is made once the booking is fully paid.' };
  // the last payment is "received now"; anything paid before it is "paid earlier"
  const last = [...pays].reverse().find((p) => p.kind !== 'refund');
  const received = Math.min(paid, Number(last?.amount) || paid);
  return { ...extras, previouslyPaid: paid - received, received, balance: 0 };
}

const METHODS = ['Cash', 'Bank transfer', 'Card'];

// Makes an invoice for a booking. Returns { invoice, invoices } (the booking's new invoice
// list) or { error, status }.
export async function makeInvoice(b, type, method) {
  if (b.status === 'cancelled') return { error: 'This booking is cancelled.', status: 400 };
  if (type === 'final' && (b.invoices || []).some((i) => i.type === 'final')) return { error: 'This booking already has a final invoice. Send that one again.', status: 409 };
  const amounts = invoiceAmounts(b, type);
  if (amounts.error) return { error: amounts.error, status: 400 };
  const last = [...paymentsOf(b)].reverse().find((p) => p.kind !== 'refund');
  const invoice = { no: await invoiceNumber(), type, token: invoiceToken(), date: new Date().toISOString(), method: METHODS.includes(method) ? method : last?.method || 'Cash', ...amounts };
  return { invoice, invoices: [...(b.invoices || []), invoice] };
}
