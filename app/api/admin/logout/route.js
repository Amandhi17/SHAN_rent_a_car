import { NextResponse } from 'next/server';
import { cookieOptions, COOKIE } from '@/lib/auth';

// Logout button (a form post): clear the login cookie and go straight to the home page.
export async function POST() {
  const res = new NextResponse(null, { status: 303, headers: { Location: '/', 'Cache-Control': 'no-store' } });
  res.cookies.set(COOKIE, '', cookieOptions(0));
  return res;
}
