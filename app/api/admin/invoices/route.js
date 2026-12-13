import { NextResponse } from 'next/server';
import { isLoggedIn } from '@/lib/auth';
import { list, update } from '@/lib/store';
import { makeInvoice } from '@/lib/invoices';

export const runtime = 'nodejs';

// Make an invoice for a booking from its payments: { id, type: 'advance' | 'final' }
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const type = body.type === 'final' ? 'final' : body.type === 'advance' ? 'advance' : '';
  if (!type) return NextResponse.json({ error: 'Bad invoice type.' }, { status: 400 });
  const b = (await list('bookings')).find((x) => x.id === String(body.id || ''));
  if (!b) return NextResponse.json({ error: 'Booking not found.' }, { status: 404 });
  const r = await makeInvoice(b, type, body.method);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.status });
  const row = await update('bookings', b.id, { invoices: r.invoices, updatedAt: new Date().toISOString() });
  return NextResponse.json({ invoice: r.invoice, booking: row });
}
