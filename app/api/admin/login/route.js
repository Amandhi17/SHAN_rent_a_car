import { NextResponse } from 'next/server';
import { checkPhone, checkPassword, makeSession, cookieOptions, COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';

// Small brake on password guessing (per server instance).
const fails = new Map();

export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const f = fails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute and try again.' }, { status: 429 });
  }

  const { phone, password } = await req.json().catch(() => ({}));
  // check both every time, and never say which one was wrong
  const phoneOk = checkPhone(phone);
  const passwordOk = await checkPassword(password);
  if (!phoneOk || !passwordOk) {
    f.n += 1;
    if (f.n >= 5) { f.n = 0; f.until = Date.now() + 60_000; }
    fails.set(ip, f);
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Wrong phone number or password.' }, { status: 401 });
  }

  fails.delete(ip);
  const s = await makeSession(); // ends when the browser closes, or after 30 minutes with no activity
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, s.value, cookieOptions(s.maxAge));
  return res;
}
