import { NextResponse } from 'next/server';
import { isLoggedIn, checkPassword } from '@/lib/auth';
import { createRecoveryKey } from '@/lib/adminPassword';

export const runtime = 'nodejs';

// Settings → Recovery key: make a new key (the old one stops working). Needs the current password.
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  const { password } = await req.json().catch(() => ({}));
  if (!(await checkPassword(password))) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Wrong password.' }, { status: 403 });
  }
  try {
    return NextResponse.json({ key: await createRecoveryKey() });
  } catch (e) {
    console.error('Could not create a recovery key:', e.message);
    return NextResponse.json({ error: 'Could not create the key. Please try again.' }, { status: 500 });
  }
}
