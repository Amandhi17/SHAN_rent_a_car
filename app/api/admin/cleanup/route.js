import { NextResponse } from 'next/server';
import { isLoggedIn, checkPassword } from '@/lib/auth';
import { listAll, clearAll } from '@/lib/store';
import { dbEnabled, getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Settings → Clear test data.
// GET: a backup (JSON file) of all bookings and expenses, to download before clearing.
export async function GET() {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const [bookings, expenses] = await Promise.all([listAll('bookings'), listAll('expenses')]);
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify({ savedAt: new Date().toISOString(), bookings, expenses }, null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="shan-rent-a-car-backup-${day}.json"`, 'Cache-Control': 'no-store' },
  });
}

// POST { password, confirm: 'DELETE', bookings, expenses, invoices }: deletes the chosen data.
// Cars, prices, rates and the admin login are never touched.
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (String(body.confirm || '').trim().toUpperCase() !== 'DELETE') return NextResponse.json({ error: 'Type DELETE to confirm.' }, { status: 400 });
  if (!(await checkPassword(body.password))) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Wrong password.' }, { status: 403 });
  }
  if (!body.bookings && !body.expenses && !body.invoices) return NextResponse.json({ error: 'Choose what to delete.' }, { status: 400 });
  const done = { bookings: 0, expenses: 0, invoices: false };
  try {
    if (body.bookings) done.bookings = await clearAll('bookings');
    if (body.expenses) done.expenses = await clearAll('expenses');
    if (body.invoices && dbEnabled) {
      const db = await getDb();
      await db.collection('settings').deleteOne({ _id: 'invoice-counter' });
      done.invoices = true;
    } else if (body.invoices) done.invoices = true;
  } catch (e) {
    console.error('Clear test data failed:', e.message);
    return NextResponse.json({ error: 'Could not delete everything. Please try again.', done }, { status: 500 });
  }
  return NextResponse.json({ ok: true, done });
}
