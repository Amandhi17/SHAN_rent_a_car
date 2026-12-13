import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { isLoggedIn } from '@/lib/auth';
import { add, update, remove, listAll } from '@/lib/store';
import { todayLK } from '@/lib/admin';
import { getCars } from '@/lib/carsRepo';
import { CATEGORY_LABEL, PAY_METHODS } from '@/lib/finance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status = 400) => NextResponse.json({ error }, { status });
const newId = () => 'EXP-' + crypto.randomBytes(5).toString('hex').toUpperCase();

// Checks a form and returns the clean expense fields, or { error }.
async function clean(body) {
  const date = String(body.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T00:00:00Z'))) return { error: 'Please choose the date of the expense.' };
  if (date > todayLK()) return { error: "The date can't be in the future." };
  if (date < '2015-01-01') return { error: 'Please check the date.' };
  const amount = Math.round(Number(String(body.amount ?? '').replace(/[,\s]/g, '')));
  if (!Number.isFinite(amount) || amount < 1) return { error: 'Please enter the amount (Rs.).' };
  if (amount > 100000000) return { error: 'That amount looks too large. Please check it.' };
  const category = String(body.category || '');
  if (!CATEGORY_LABEL[category]) return { error: 'Please choose a category.' };
  const method = PAY_METHODS.includes(body.method) ? body.method : 'Cash';
  const note = String(body.note || '').trim().replace(/\s+/g, ' ').slice(0, 200);
  let car = '', carName = '';
  if (body.car) {
    const found = (await getCars({ includeHidden: true })).find((c) => c.slug === body.car);
    if (!found) return { error: 'That vehicle was not found.' };
    car = found.slug;
    carName = found.name;
  }
  return { fields: { date, amount, category, method, note, car, carName } };
}

export async function POST(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const r = await clean(await req.json().catch(() => ({})));
  if (r.error) return fail(r.error);
  const row = { id: newId(), ...r.fields, createdAt: new Date().toISOString() };
  await add('expenses', row);
  return NextResponse.json({ expense: row });
}

export async function PATCH(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || '');
  if (!(await listAll('expenses')).some((x) => x.id === id)) return fail('Expense not found.', 404);
  const r = await clean(body);
  if (r.error) return fail(r.error);
  const row = await update('expenses', id, { ...r.fields, updatedAt: new Date().toISOString() });
  return NextResponse.json({ expense: row });
}

export async function DELETE(req) {
  if (!(await isLoggedIn())) return fail('Your login has expired. Please log in again.', 401);
  const { id } = await req.json().catch(() => ({}));
  if (!(await remove('expenses', String(id || '')))) return fail('Expense not found.', 404);
  return NextResponse.json({ ok: true });
}
