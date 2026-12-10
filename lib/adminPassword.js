// Admin password that can be changed from the website ("Forgot password?").
// Server-only.
// - Until it is changed, the password is ADMIN_KEY from .env.local / Netlify.
// - After a reset, a salted scrypt hash is saved (MongoDB "settings" collection,
//   or data/admin.json without a database) and ADMIN_KEY is no longer accepted.
// - Changing the password bumps a version number, which logs out every other device.
import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { dbEnabled, getDb } from './db';

export const ADMIN_KEY = process.env.ADMIN_KEY || (process.env.NODE_ENV === 'production' ? '' : 'shan');
const FILE = path.join(process.cwd(), 'data', 'admin.json');
const DOC = 'admin';

// ---------- storage (cached for a few seconds: it is read on every admin request) ----------
let cache = { at: 0, value: null };
const TTL = 15_000;

async function readState() {
  if (dbEnabled) {
    const db = await getDb();
    return (await db.collection('settings').findOne({ _id: DOC }, { projection: { _id: 0 } })) || {};
  }
  try {
    return JSON.parse(await fs.readFile(FILE, 'utf8'));
  } catch {
    return {};
  }
}

async function writeState(patch) {
  if (dbEnabled) {
    const db = await getDb();
    await db.collection('settings').updateOne({ _id: DOC }, { $set: patch }, { upsert: true });
  } else {
    const cur = await readState();
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify({ ...cur, ...patch }, null, 2));
  }
  cache = { at: 0, value: null };
}

export async function getState({ fresh = false } = {}) {
  if (!fresh && cache.value && Date.now() - cache.at < TTL) return cache.value;
  try {
    const value = await readState();
    cache = { at: Date.now(), value };
    return value;
  } catch (e) {
    console.error('Could not read admin settings:', e.message);
    // can't tell if the password was changed → fail closed (no login) rather than accept ADMIN_KEY
    return cache.value || { unreadable: true };
  }
}

// ---------- hashing ----------
const scrypt = (pw, salt) => new Promise((resolve, reject) => crypto.scrypt(pw, salt, 64, (err, key) => (err ? reject(err) : resolve(key))));
const sha = (v) => crypto.createHash('sha256').update(String(v)).digest();
const sameBuf = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

export async function verifyPassword(pw) {
  if (!ADMIN_KEY || typeof pw !== 'string' || !pw) return false;
  const s = await getState();
  if (s.unreadable) return false;
  if (s.passwordHash && s.salt) {
    const key = await scrypt(pw, Buffer.from(s.salt, 'hex'));
    return sameBuf(key, Buffer.from(s.passwordHash, 'hex'));
  }
  return sameBuf(sha(pw), sha(ADMIN_KEY));
}

export async function setPassword(pw) {
  const s = await getState({ fresh: true });
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt);
  await writeState({ passwordHash: key.toString('hex'), salt: salt.toString('hex'), version: (s.version || 0) + 1, changedAt: new Date().toISOString(), resetLink: null });
}

// Secret for signing login cookies: changes whenever the password changes.
export async function sessionSecret() {
  if (!ADMIN_KEY) return '';
  const s = await getState();
  if (s.unreadable) return '';
  return `${ADMIN_KEY}:${s.version || 0}`;
}

export async function passwordInfo() {
  const s = await getState();
  return { custom: Boolean(s.passwordHash), changedAt: s.changedAt || null };
}

// ---------- reset link (emailed) ----------
// A one-time link like /admin/reset?token=… that works for 30 minutes.
const LINK_LIFE = 30 * 60_000;
const RESEND_AFTER = 60_000; // 1 minute between emails
const MAX_SENDS_PER_HOUR = 5;

export const passwordProblem = (pw) =>
  typeof pw !== 'string' || pw.length < 8 ? 'Use at least 8 characters.'
    : !/[A-Za-z]/.test(pw) || !/\d/.test(pw) ? 'Use letters and numbers.'
      : pw.length > 128 ? 'That password is too long.' : '';

// → { token } or { error, wait } (wait = seconds)
export async function createResetToken() {
  const s = await getState({ fresh: true });
  const now = Date.now();
  const sends = (s.resetLink?.sends || []).filter((t) => now - t < 3600_000);
  const last = sends[sends.length - 1] || 0;
  if (now - last < RESEND_AFTER) return { error: 'Please wait a moment before asking for another link.', wait: Math.ceil((RESEND_AFTER - (now - last)) / 1000) };
  if (sends.length >= MAX_SENDS_PER_HOUR) return { error: 'Too many reset emails. Please try again in an hour.' };
  const token = crypto.randomBytes(32).toString('base64url');
  await writeState({ resetLink: { hash: sha(token).toString('hex'), expires: now + LINK_LIFE, sends: [...sends, now] } });
  return { token };
}

// → '' if the link is valid, otherwise an error message. consume = use it up.
export async function checkResetToken(token, { consume = false } = {}) {
  const s = await getState({ fresh: true });
  const r = s.resetLink;
  const t = String(token || '');
  if (!r?.hash || t.length < 30 || !sameBuf(sha(t), Buffer.from(r.hash, 'hex'))) return 'This reset link is not valid or was already used. Please ask for a new one.';
  if (Date.now() > r.expires) return 'This reset link has expired. Please ask for a new one.';
  if (consume) await writeState({ resetLink: { ...r, hash: null } });
  return '';
}

// ---------- recovery key (works without email or SMS) ----------
// A one-time key like SHAN-7K2P-9QXM-4LDA-H8RT, shown once in Settings. The shop keeps it
// somewhere safe; with it the password can be reset from "Forgot password?".
// Using it gives a new key straight away.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const KEY_TRIES = 5;
const KEY_WINDOW = 15 * 60_000;

const cleanKey = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^SHAN/, '');

export async function createRecoveryKey() {
  const raw = Array.from({ length: 16 }, () => ALPHABET[crypto.randomInt(0, ALPHABET.length)]).join('');
  await writeState({ recovery: { hash: sha(raw).toString('hex'), createdAt: new Date().toISOString() }, recoveryTries: null });
  return `SHAN-${raw.match(/.{4}/g).join('-')}`;
}

export async function recoveryInfo() {
  const s = await getState();
  return { created: Boolean(s.recovery?.hash), createdAt: s.recovery?.createdAt || null };
}

// → '' if phoneOk and the key is right, otherwise an error message (wrong tries are limited)
export async function checkRecoveryKey(key, phoneOk) {
  const s = await getState({ fresh: true });
  const now = Date.now();
  const t = s.recoveryTries && now - s.recoveryTries.since < KEY_WINDOW ? s.recoveryTries : { count: 0, since: now };
  if (t.count >= KEY_TRIES) return `Too many wrong tries. Please wait ${Math.ceil((KEY_WINDOW - (now - t.since)) / 60000)} minutes and try again.`;
  if (!s.recovery?.hash) return 'No recovery key has been set up yet. Please contact your website developer.';
  const k = cleanKey(key);
  const ok = phoneOk && k.length === 16 && sameBuf(sha(k), Buffer.from(s.recovery.hash, 'hex'));
  if (!ok) {
    await writeState({ recoveryTries: { count: t.count + 1, since: t.since } });
    const left = KEY_TRIES - t.count - 1;
    return left > 0 ? `The phone number or recovery key is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Please wait 15 minutes and try again.';
  }
  return '';
}


// ---------- phone-number-only reset (temporary, simple mode) ----------
// "Forgot password?" → admin phone number → new password twice. No code or key.
// ⚠ The admin number is public on the website, so anyone who knows it can change the password.
// It turns off by itself once the reset email is set up (SMTP_USER/SMTP_PASS); PHONE_RESET=off/on overrides.
export const phoneResetEnabled = () => {
  const v = String(process.env.PHONE_RESET || '').toLowerCase();
  if (v === 'off') return false;
  if (v === 'on') return true;
  return !(process.env.SMTP_USER && process.env.SMTP_PASS); // on only until the reset email is set up
};
const PHONE_RESETS_PER_DAY = 3;

// → '' if a reset is allowed now, otherwise an error message
export async function phoneResetAllowed() {
  const s = await getState({ fresh: true });
  const recent = (s.phoneResets || []).filter((t) => Date.now() - t < 86400_000);
  return recent.length >= PHONE_RESETS_PER_DAY ? 'The password was already reset several times today. Please try again tomorrow or contact your website developer.' : '';
}

export async function notePhoneReset() {
  const s = await getState({ fresh: true });
  const recent = (s.phoneResets || []).filter((t) => Date.now() - t < 86400_000);
  await writeState({ phoneResets: [...recent, Date.now()], changedBy: 'phone' });
}
