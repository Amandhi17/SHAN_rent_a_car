import { NextResponse } from 'next/server';
import { checkPhone } from '@/lib/auth';
import { phoneResetEnabled, phoneResetAllowed, notePhoneReset, setPassword, passwordProblem } from '@/lib/adminPassword';

export const runtime = 'nodejs';

// "Forgot password?" in simple mode: the admin phone number + a new password (see lib/adminPassword.js).
// action "check": is it the admin number?   action "reset": save the new password.
const fails = new Map(); // wrong numbers per visitor (per server instance)

export async function POST(req) {
  if (!phoneResetEnabled()) return NextResponse.json({ error: 'This way of resetting the password is turned off.' }, { status: 403 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const f = fails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return NextResponse.json({ error: 'Too many wrong tries. Please wait 15 minutes and try again.' }, { status: 429 });

  const { action, phone, password, confirm } = await req.json().catch(() => ({}));
  if (!checkPhone(phone)) {
    f.n += 1;
    if (f.n >= 5) { f.n = 0; f.until = Date.now() + 15 * 60_000; }
    fails.set(ip, f);
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'This is not the admin phone number.' }, { status: 400 });
  }
  fails.delete(ip);

  const limit = await phoneResetAllowed().catch(() => '');
  if (limit) return NextResponse.json({ error: limit }, { status: 429 });
  if (action === 'check') return NextResponse.json({ ok: true });

  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (password !== confirm) return NextResponse.json({ error: 'The two passwords are not the same.' }, { status: 400 });
  try {
    await setPassword(password);
    await notePhoneReset();
  } catch (e) {
    console.error('Could not reset the password:', e.message);
    return NextResponse.json({ error: 'Could not save the new password. Please try again.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
