import { NextResponse } from 'next/server';
import { isValidPhone, PHONE_RULE } from '@/lib/phone';
import { add, update } from '@/lib/store';
import { isLoggedIn } from '@/lib/auth';

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 80);
  const phone = String(body.phone || '').replace(/[\s-]/g, '');
  const message = String(body.message || '').trim().slice(0, 1000);
  if (!name || !phone || !message) return NextResponse.json({ error: 'Please fill in your name, phone and message.' }, { status: 400 });
  if (!isValidPhone(phone)) return NextResponse.json({ error: PHONE_RULE }, { status: 400 });
  await add('enquiries', { id: 'EQ-' + Date.now().toString(36).toUpperCase(), createdAt: new Date().toISOString(), status: 'new', name, phone, message });
  return NextResponse.json({ ok: true }, { status: 201 });
}

// Admin: mark a message as done (replied) or new again
export async function PATCH(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  const { id, status } = await req.json().catch(() => ({}));
  if (!['new', 'done'].includes(status)) return NextResponse.json({ error: 'Bad status' }, { status: 400 });
  const row = await update('enquiries', String(id || ''), status === 'done' ? { status, repliedAt: new Date().toISOString() } : { status });
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ enquiry: row });
}
