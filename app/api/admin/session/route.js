import { NextResponse } from 'next/server';
import { getSession, makeSession, cookieOptions, COOKIE } from '@/lib/auth';

export const runtime = 'nodejs';

// The admin pages call this while the admin is active (at most once a minute).
// It moves the auto-logout time forward. No valid login → 401, and the page goes to the login screen.
export async function POST() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: 'Logged out' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const next = await makeSession(s.since);
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(COOKIE, next.value, cookieOptions(next.maxAge));
  return res;
}
