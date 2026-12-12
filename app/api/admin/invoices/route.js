import { NextResponse } from 'next/server';
import { isLoggedIn } from '@/lib/auth';
import { list, update } from '@/lib/store';
import { getCars } from '@/lib/carsRepo';
import { invoiceNumber, invoiceToken, invoiceAmounts } from '@/lib/invoices';

export const runtime = 'nodejs';

const METHODS = ['Cash', 'Bank transfer', 'Card'];

// Create an invoice for a booking: { id, type: 'advance' | 'final', method, extraKm, otherLabel, otherAmount }
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const type = body.type === 'final' ? 'final' : body.type === 'advance' ? 'advance' : '';
  if (!type) return NextResponse.json({ error: 'Bad invoice type.' }, { status: 400 });
  const b = (await list('bookings')).find((x) => x.id === String(body.id || ''));
  if (!b) return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  if (b.status === 'cancelled') return NextResponse.json({ error: 'This booking is cancelled.' }, { status: 400 });
  if (type === 'final' && b.status === 'pending') return NextResponse.json({ error: 'Confirm the booking before making the final invoice.' }, { status: 400 });
  if (type === 'final' && (b.invoices || []).some((i) => i.type === 'final')) return NextResponse.json({ error: 'This booking already has a final invoice. Send that one again from the booking.' }, { status: 409 });

  const car = (await getCars({ includeHidden: true }).catch(() => [])).find((c) => c.slug === b.car);
  const amounts = invoiceAmounts(b, type, { extraKm: body.extraKm, extraKmRate: car?.extraKm || 0, otherLabel: body.otherLabel, otherAmount: body.otherAmount });
  if (amounts.error) return NextResponse.json({ error: amounts.error }, { status: 400 });

  const now = new Date().toISOString();
  const invoice = { no: await invoiceNumber(), type, token: invoiceToken(), date: now, method: METHODS.includes(body.method) ? body.method : 'Cash', ...amounts };
  const patch = { invoices: [...(b.invoices || []), invoice], updatedAt: now };
  if (type === 'final') Object.assign(patch, { advance: amounts.rental, advanceAt: b.advanceAt || now, paidInFull: true, paidAt: now, extraCharges: amounts.extraKmAmount + amounts.otherAmount });
  const row = await update('bookings', b.id, patch);
  return NextResponse.json({ invoice, booking: row });
}
