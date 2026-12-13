import { NextResponse } from 'next/server';
import { isLoggedIn } from '@/lib/auth';
import { saveRates } from '@/lib/rates';

export const runtime = 'nodejs';

// Save the default extra-charge rates: { driverDaily, lateHourly }
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  for (const k of ['driverDaily', 'lateHourly']) {
    const n = Number(body[k]);
    if (!Number.isFinite(n) || n < 0 || n > 1000000) return NextResponse.json({ error: 'Please check the rates.' }, { status: 400 });
  }
  return NextResponse.json({ rates: await saveRates(body) });
}
