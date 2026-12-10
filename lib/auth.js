// Admin login: an allowed phone number (ADMIN_PHONES) + the admin password
// → a signed, httpOnly session cookie.
// Server-only. Set these in .env.local and in Netlify's environment variables.
// The password starts as ADMIN_KEY and can be changed with "Forgot password?" (lib/adminPassword.js).
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { site } from './site';
import { normalizePhone } from './phone';
import { verifyPassword, sessionSecret } from './adminPassword';

export const COOKIE = 'shan_admin';
const HOUR = 60 * 60;

const sign = (secret, v) => crypto.createHmac('sha256', secret).update(v).digest('hex');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Phone numbers are compared in international form (see lib/phone.js)
// Who may log in: ADMIN_PHONES="0716259621,0771234567". If not set, site.adminPhone.
const ADMIN_PHONES = (process.env.ADMIN_PHONES || site.adminPhone).split(',').map(normalizePhone).filter((n) => n.length >= 9);

export function checkPhone(phone) {
  const n = normalizePhone(phone);
  return n.length >= 9 && ADMIN_PHONES.includes(n);
}

export async function checkPassword(pw) {
  return verifyPassword(pw);
}

// remember = true  → stay logged in for 30 days
// remember = false → cookie ends when the browser closes (and the token expires after 12 hours)
export async function makeSession(remember = false) {
  const life = remember ? 30 * 24 * HOUR : 12 * HOUR;
  const exp = String(Date.now() + life * 1000);
  return { value: `${exp}.${sign(await sessionSecret(), exp)}`, maxAge: remember ? life : undefined };
}

async function validToken(token) {
  if (typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const secret = await sessionSecret();
  return Boolean(secret) && same(sig, sign(secret, exp));
}

// For server components / route handlers.
export async function isLoggedIn() {
  const store = await cookies();
  return validToken(store.get(COOKIE)?.value);
}

export const cookieOptions = (maxAge) => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
});
