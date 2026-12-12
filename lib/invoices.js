// Invoices for bookings (server only).
// Each invoice is saved inside its booking (booking.invoices) and has:
//  - a number: INV-YYMM-0001 (counts up for the whole business, never reused)
//  - a secret token for the customer's PDF link: /invoice/<token>
// Types: "advance" (the advance the customer paid) and "final" (full payment, with any
// extra km or other charges at the end of the rental).
import crypto from 'crypto';
import { dbEnabled, getDb } from './db';
import { list } from './store';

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

// Works out the amounts for a new invoice. Returns { invoice fields } or { error }.
export function invoiceAmounts(b, type, { extraKm = 0, extraKmRate = 0, otherLabel = '', otherAmount = 0 } = {}) {
  const rental = Math.round(Number(b.total) || 0);
  const days = Number(b.days) || 0;
  const daily = days ? Math.round(rental / days) : rental;
  const advance = Math.min(rental, Math.max(0, Math.round(Number(b.advance) || 0)));
  if (type === 'advance') {
    if (advance <= 0) return { error: 'Record the advance payment first, then create the advance invoice.' };
    return { rental, days, daily, extraKm: 0, extraKmRate: 0, extraKmAmount: 0, otherLabel: '', otherAmount: 0, grandTotal: rental, previouslyPaid: 0, received: advance, balance: rental - advance };
  }
  const km = Math.max(0, Math.round(Number(extraKm) || 0));
  const rate = Math.max(0, Math.round(Number(extraKmRate) || 0));
  const other = Math.max(0, Math.round(Number(otherAmount) || 0));
  if (km > 100000 || other > 10000000) return { error: 'Please check the extra charges.' };
  const extraKmAmount = km * rate;
  const grandTotal = rental + extraKmAmount + other;
  return {
    rental, days, daily,
    extraKm: km, extraKmRate: rate, extraKmAmount,
    otherLabel: other ? String(otherLabel || 'Other charges').trim().slice(0, 60) || 'Other charges' : '',
    otherAmount: other,
    grandTotal, previouslyPaid: advance, received: grandTotal - advance, balance: 0,
  };
}
