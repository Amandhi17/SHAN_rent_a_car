import { NextResponse } from 'next/server';
import { getSession, checkPassword, makeSession, cookieOptions, COOKIE } from '@/lib/auth';
import { setPassword, passwordProblem } from '@/lib/adminPassword';

export const runtime = 'nodejs';

// Settings → Change password (current password + new password twice).
// Other devices are logged out; this one stays logged in.
export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const { current, password, confirm } = await req.json().catch(() => ({}));
  if (!(await checkPassword(current))) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Your current password is not right.' }, { status: 403 });
  }
  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (password !== confirm) return NextResponse.json({ error: 'The two new passwords are not the same.' }, { status: 400 });
  if (password === current) return NextResponse.json({ error: 'The new password must be different from the current one.' }, { status: 400 });

  try {
    await setPassword(password);
  } catch (e) {
    console.error('Could not change the password:', e.message);
    return NextResponse.json({ error: 'Could not save the new password. Please try again.' }, { status: 500 });
  }
  // the password change signs every login out; give this device a fresh login (same start time)
  const s = await makeSession(session.since);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, s.value, cookieOptions(s.maxAge));
  return res;
}
