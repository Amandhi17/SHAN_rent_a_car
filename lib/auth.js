// Admin login: an allowed phone number (ADMIN_PHONES) + the admin password
// → a signed, httpOnly session cookie.
// Server-only. Set these in .env.local and in the hosting's environment variables.
//
// Keeping the admin safe on a shared computer:
//  - the cookie ends when the browser closes (no "remember me")
//  - auto logout after IDLE_MINUTES with no activity: the admin pages ping /api/admin/session
//    while the admin is active, which moves the expiry forward (components/admin/IdleLogout.js)
//  - a login never lasts longer than 12 hours
//  - opening the login page ends any old login, so "Login" always asks for the password
// The password starts as ADMIN_KEY and can be changed with "Forgot password?" (lib/adminPassword.js).
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { site } from './site';
import { normalizePhone } from './phone';
import { verifyPassword, sessionSecret } from './adminPassword';
import { IDLE_MINUTES } from './idle';

export { IDLE_MINUTES };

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

// The server allows one extra minute, because the admin pages ping at most once a minute.
const IDLE_MS = (IDLE_MINUTES + 1) * 60 * 1000;
const MAX_MS = 12 * HOUR * 1000; // the longest a login can last, active or not

// Token: "<logged in at>.<expires at>.<signature>". `since` stays the same when the login is renewed.
export async function makeSession(since = Date.now()) {
  const exp = Math.min(Date.now() + IDLE_MS, since + MAX_MS);
  const body = `${since}.${exp}`;
  // no maxAge → a browser-session cookie: it is deleted when the browser closes
  return { value: `${body}.${sign(await sessionSecret(), body)}`, maxAge: undefined };
}

async function readToken(token) {
  if (typeof token !== 'string') return null;
  const [since, exp, sig] = token.split('.');
  if (!since || !exp || !sig || Number(exp) < Date.now()) return null;
  const secret = await sessionSecret();
  if (!secret || !same(sig, sign(secret, `${since}.${exp}`))) return null;
  return { since: Number(since), exp: Number(exp) };
}

// The current login ({ since, exp }) or null. For server components / route handlers.
export async function getSession() {
  const store = await cookies();
  return readToken(store.get(COOKIE)?.value);
}

export async function isLoggedIn() {
  return Boolean(await getSession());
}

export const cookieOptions = (maxAge) => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
});
