import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { paymentFields } from '@/lib/payments';
import { getRates } from '@/lib/rates';
import { todayLK } from '@/lib/availability';
import { uniqueBookingRef } from '@/lib/bookingRef';
import { isValidPhone, PHONE_RULE } from '@/lib/phone';
import { isValidEmail, cleanEmail, cleanCity, EMAIL_RULE } from '@/lib/email';
import { isLoggedIn } from '@/lib/auth';
import { getCar } from '@/lib/carsRepo';
import { quote } from '@/lib/pricing';
import { add, list, activeBookingsForCar } from '@/lib/store';

const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
const lkr = (n) => 'Rs. ' + Math.round(Number(n) || 0).toLocaleString('en-LK');

// Admin only: add a booking taken by phone or at the office.
// Same checks as the website booking (car free, price worked out here), but it can be
// saved straight away as confirmed, and earlier dates are allowed for record keeping.
// The payments a new phone booking starts with: the advance (if any), and for a rental that is
// already over (completed), the rest paid on the return day.
function startPayments(b, advance) {
  const today = todayLK();
  const at = new Date().toISOString();
  const pays = [];
  const grand = b.total + (b.extraCharges || 0);
  if (advance > 0) pays.push({ id: 'PAY-' + crypto.randomBytes(4).toString('hex').toUpperCase(), kind: b.status === 'completed' || advance >= grand ? 'full' : 'advance', amount: advance, method: 'Cash', date: today, note: '', createdAt: at });
  if (b.status === 'completed' && advance < grand) pays.push({ id: 'PAY-' + crypto.randomBytes(4).toString('hex').toUpperCase(), kind: 'full', amount: grand - advance, method: 'Cash', date: b.to < today ? b.to : today, note: '', createdAt: at });
  return paymentFields(b, pays);
}

export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

  const car = await getCar(String(body.car || ''), { includeHidden: true });
  const name = String(body.name || '').trim().slice(0, 80);
  const phone = String(body.phone || '').replace(/[\s-]/g, '');

  if (!car) return NextResponse.json({ error: 'Please choose a car.' }, { status: 400 });
  if (!name) return NextResponse.json({ error: "Please enter the customer's name." }, { status: 400 });
  if (!isValidPhone(phone)) return NextResponse.json({ error: PHONE_RULE }, { status: 400 });
  if (!isValidEmail(body.email)) return NextResponse.json({ error: EMAIL_RULE }, { status: 400 });
  if (!isDate(body.from) || !isDate(body.to)) return NextResponse.json({ error: 'Please choose the dates.' }, { status: 400 });

  const q = quote(car, body.from, body.to);
  if (q.days < 1) return NextResponse.json({ error: 'Return date must be after the pick-up date.' }, { status: 400 });
  if (q.days > 90) return NextResponse.json({ error: 'Bookings can be up to 90 days.' }, { status: 400 });

  // "with driver": a driver charge for every day of the rental
  const extraItems = [];
  if (body.withDriver) {
    const rate = Math.round(Number(body.driverRate) || 0) || (await getRates()).driverDaily;
    if (rate < 1 || rate > 1000000) return NextResponse.json({ error: 'Please check the driver rate per day.' }, { status: 400 });
    extraItems.push({ id: 'CHG-' + crypto.randomBytes(4).toString('hex').toUpperCase(), type: 'driver', label: 'Driver', qty: q.days, unit: 'day', rate, amount: q.days * rate, note: '', createdAt: new Date().toISOString() });
  }
  const extraCharges = extraItems.reduce((s, x) => s + x.amount, 0);
  const grand = q.total + extraCharges;

  const advance = Math.round(Number(body.advance) || 0);
  if (advance < 0) return NextResponse.json({ error: 'Please enter a valid advance amount.' }, { status: 400 });
  if (advance > grand) return NextResponse.json({ error: `The advance can't be more than the total (${lkr(grand)}).` }, { status: 400 });

  const status = ['pending', 'confirmed', 'completed'].includes(body.status) ? body.status : 'confirmed';
  if (status !== 'completed') {
    const existing = await activeBookingsForCar(car.slug);
    if (existing.some((b) => overlaps(b.from, b.to, body.from, body.to))) {
      return NextResponse.json({ error: `The ${car.name} is already booked for some of those dates.` }, { status: 409 });
    }
  }

  const now = new Date().toISOString();
  const booking = {
    id: uniqueBookingRef(await list('bookings')),
    createdAt: now,
    updatedAt: now,
    status,
    source: 'admin',
    car: car.slug,
    carName: car.name,
    from: body.from,
    to: body.to,
    days: q.days,
    total: q.total,
    extraItems,
    extraCharges,
    ...startPayments({ total: q.total, extraCharges, status, to: body.to }, advance),
    name,
    phone,
    email: cleanEmail(body.email),
    city: cleanCity(body.city),
    notes: String(body.notes || '').trim().slice(0, 500),
  };
  await add('bookings', booking);
  return NextResponse.json({ booking }, { status: 201 });
}
