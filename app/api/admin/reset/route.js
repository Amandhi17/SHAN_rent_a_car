import { NextResponse } from 'next/server';
import { checkResetToken, setPassword, passwordProblem } from '@/lib/adminPassword';

export const runtime = 'nodejs';

// "Forgot password?" step 2 (the page the email link opens): save the new password.
// Saving a new password logs out every device and makes old links stop working.
export async function POST(req) {
  const { token, password, confirm } = await req.json().catch(() => ({}));
  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (password !== confirm) return NextResponse.json({ error: 'The two passwords are not the same.' }, { status: 400 });

  const linkError = await checkResetToken(token, { consume: true }).catch(() => 'Something went wrong. Please try again.');
  if (linkError) return NextResponse.json({ error: linkError, expired: true }, { status: 400 });

  try {
    await setPassword(password);
  } catch (e) {
    console.error('Could not save the new password:', e.message);
    return NextResponse.json({ error: 'Could not save the new password. Please try again.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
