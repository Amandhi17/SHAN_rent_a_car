import { NextResponse } from 'next/server';
import { uniqueBookingRef } from '@/lib/bookingRef';
import { isValidPhone, PHONE_RULE } from '@/lib/phone';
import { isValidEmail, cleanEmail, cleanCity, EMAIL_RULE } from '@/lib/email';
import { getCar } from '@/lib/carsRepo';
import { isLoggedIn } from '@/lib/auth';
import { quote } from '@/lib/pricing';
import { add, update, list, activeBookingsForCar } from '@/lib/store';
import { niceDate } from '@/lib/format';
import { paymentsOf } from '@/lib/payments';

const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const car = await getCar(body.car);
  const name = String(body.name || '').trim().slice(0, 80);
  const phone = String(body.phone || '').replace(/[\s-]/g, '');
  const today = new Date().toISOString().slice(0, 10);

  if (!car) return NextResponse.json({ error: 'Please choose a car.' }, { status: 400 });
  if (!name) return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
  if (!isValidPhone(phone)) return NextResponse.json({ error: PHONE_RULE }, { status: 400 });
  if (!isValidEmail(body.email)) return NextResponse.json({ error: EMAIL_RULE }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.from) || !/^\d{4}-\d{2}-\d{2}$/.test(body.to)) return NextResponse.json({ error: 'Please choose your dates.' }, { status: 400 });
  if (body.from < today) return NextResponse.json({ error: 'Pick-up date cannot be in the past.' }, { status: 400 });

  // prices are always recalculated on the server
  const q = quote(car, body.from, body.to);
  if (q.days < 1) return NextResponse.json({ error: 'Return date must be after the pick-up date.' }, { status: 400 });
  if (q.days > 90) return NextResponse.json({ error: 'For rentals over 90 days please call us.' }, { status: 400 });

  // simple availability check against existing bookings for this model
  const existing = await activeBookingsForCar(car.slug);
  const clash = existing.find((b) => overlaps(b.from, b.to, body.from, body.to));
  if (clash) {
    return NextResponse.json({ error: `Sorry, the ${car.name} is booked from ${niceDate(clash.from)} to ${niceDate(clash.to)}. Please choose other dates or a similar car.` }, { status: 409 });
  }

  const booking = {
    id: uniqueBookingRef(await list('bookings')),
    createdAt: new Date().toISOString(),
    status: 'pending',
    payments: [],
    car: car.slug,
    carName: car.name,
    from: body.from,
    to: body.to,
    days: q.days,
    total: q.total,
    name,
    phone,
    email: cleanEmail(body.email),
    city: cleanCity(body.city),
    notes: String(body.notes || '').trim().slice(0, 500),
  };
  await add('bookings', booking);
  return NextResponse.json({ booking }, { status: 201 });
}

// used by the admin panel: pending → confirmed → completed (returned), or cancelled.
export async function PATCH(req) {
  const body = await req.json().catch(() => ({}));
  const { id, status } = body;
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  // payments are added with /api/admin/payments (the Pay button)
  if (body.advance !== undefined && status === undefined) return NextResponse.json({ error: 'Please use the Pay button to add payments.' }, { status: 400 });
  if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) return NextResponse.json({ error: 'Bad status' }, { status: 400 });
  const b = (await list('bookings')).find((x) => x.id === String(id || ''));
  if (!b) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // confirming blocks the dates on the website — make sure they aren't taken already
  if (status === 'confirmed') {
    {
      const other = (await activeBookingsForCar(b.car)).find((x) => x.id !== b.id && overlaps(x.from, x.to, b.from, b.to));
      if (other) return NextResponse.json({ error: `Can't confirm: the ${b.carName} is already confirmed for ${other.id} (${niceDate(other.from)} – ${niceDate(other.to)}). Cancel or move one of them first.` }, { status: 409 });
    }
  }
  const patch = { status, updatedAt: new Date().toISOString() };
  // older bookings keep their payments as they are now (so "returned" no longer means "paid")
  if (!Array.isArray(b.payments)) patch.payments = paymentsOf(b);
  const row = await update('bookings', b.id, patch);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ booking: row });
}
