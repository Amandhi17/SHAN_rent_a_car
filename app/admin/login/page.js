import { redirect } from 'next/navigation';
import { isLoggedIn, IDLE_MINUTES } from '@/lib/auth';
import AdminLogin from '@/components/AdminLogin';
import { warmDb } from '@/lib/db';
import { recoveryInfo, phoneResetEnabled } from '@/lib/adminPassword';
import { mailEnabled } from '@/lib/mailer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin login', robots: { index: false } };

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  // Opening the login page always ends an old login (someone may have forgotten to log out),
  // so the password is needed every time. The logout route clears the cookie and comes back here.
  if (await isLoggedIn()) {
    const back = sp?.forgot === '1' ? '/admin/login?forgot=1' : '/admin/login';
    redirect(`/api/admin/logout?next=${encodeURIComponent(back)}`);
  }
  warmDb(); // connect to the database now, so the dashboard opens fast after login
  // which "Forgot password?" options are set up
  //   link: the email reset link (also works locally without email: the link is printed in the terminal)
  const resetMethods = { link: mailEnabled() || process.env.NODE_ENV !== 'production', phone: phoneResetEnabled(), key: (await recoveryInfo()).created };
  return <AdminLogin resetMethods={resetMethods} startForgot={sp?.forgot === '1'} timedOut={sp?.timeout === '1'} idleMinutes={IDLE_MINUTES} />;
}
