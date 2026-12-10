import { NextResponse } from 'next/server';
import { checkPhone } from '@/lib/auth';
import { checkRecoveryKey, createRecoveryKey, setPassword, passwordProblem } from '@/lib/adminPassword';

export const runtime = 'nodejs';

// "Forgot password?" with the recovery key.
// action "check": is the phone number + key right?  action "reset": save the new password.
// After a reset the old key stops working and a new key is returned (shown once).
export async function POST(req) {
  const { action, phone, key, password, confirm } = await req.json().catch(() => ({}));
  const keyError = await checkRecoveryKey(key, checkPhone(phone)).catch(() => 'Something went wrong. Please try again.');
  if (keyError) {
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: keyError }, { status: 400 });
  }
  if (action === 'check') return NextResponse.json({ ok: true });

  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (password !== confirm) return NextResponse.json({ error: 'The two passwords are not the same.' }, { status: 400 });
  try {
    await setPassword(password);
    const newKey = await createRecoveryKey();
    return NextResponse.json({ ok: true, newKey });
  } catch (e) {
    console.error('Could not reset the password:', e.message);
    return NextResponse.json({ error: 'Could not save the new password. Please try again.' }, { status: 500 });
  }
}
