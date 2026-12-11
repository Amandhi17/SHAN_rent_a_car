import { NextResponse } from 'next/server';
import { cookieOptions, COOKIE } from '@/lib/auth';

// Only same-site paths, so this can't be used to send people to another website.
const safeNext = (v, fallback) => (typeof v === 'string' && /^\/(?!\/)/.test(v) ? v : fallback);

function loggedOut(to) {
  const res = new NextResponse(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store' } });
  res.cookies.set(COOKIE, '', cookieOptions(0));
  return res;
}

// Logout button (a form post): clear the login cookie and go straight to the home page.
export async function POST(req) {
  return loggedOut(safeNext(new URL(req.url).searchParams.get('next'), '/'));
}

// The login page sends any old login here first, so "Login" always asks for the password.
export async function GET(req) {
  return loggedOut(safeNext(new URL(req.url).searchParams.get('next'), '/admin/login'));
}
