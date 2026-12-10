import { NextResponse } from 'next/server';
import { createResetToken } from '@/lib/adminPassword';
import { adminEmail, mailEnabled, resetLinkEmail, sendMail } from '@/lib/mailer';

export const runtime = 'nodejs';

// "Forgot password?" step 1: email a one-time reset link to the admin email.
// The answer is the same whether or not the email is right, so nobody can use
// this to find out the admin's email address.
export async function POST(req) {
  const { email } = await req.json().catch(() => ({}));
  const typed = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  const done = (extra = {}) => NextResponse.json({ ok: true, ...extra });

  if (typed !== adminEmail().toLowerCase()) {
    await new Promise((r) => setTimeout(r, 700));
    return done();
  }

  const dev = process.env.NODE_ENV !== 'production';
  if (!mailEnabled() && !dev) return NextResponse.json({ error: 'Password reset email is not set up yet. Please contact your website developer.' }, { status: 503 });

  const r = await createResetToken().catch(() => ({ error: 'Something went wrong. Please try again.' }));
  if (r.error) return NextResponse.json({ error: r.error, wait: r.wait }, { status: 429 });

  // the live site address (Netlify sets URL); otherwise the address this request came to
  const origin = (process.env.NODE_ENV === 'production' && process.env.URL) || new URL(req.url).origin;
  const url = `${origin}/admin/reset?token=${r.token}`;

  if (!mailEnabled()) {
    // local testing without email set up: show the link in the terminal (npm run dev)
    console.log(`\n  ── Admin password reset link (email is not set up yet) ──\n  ${url}\n`);
    return done({ devNote: 'Email is not set up yet, so the reset link was printed in the VS Code terminal (npm run dev).' });
  }
  try {
    await sendMail({ to: adminEmail(), ...resetLinkEmail(url) });
  } catch (e) {
    console.error('Could not send the reset email:', e.message);
    return NextResponse.json({ error: 'Could not send the email. Please try again in a minute.' }, { status: 502 });
  }
  return done();
}
