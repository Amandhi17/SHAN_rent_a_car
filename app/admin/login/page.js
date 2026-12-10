import { redirect } from 'next/navigation';
import { isLoggedIn } from '@/lib/auth';
import AdminLogin from '@/components/AdminLogin';
import { warmDb } from '@/lib/db';
import { recoveryInfo, phoneResetEnabled } from '@/lib/adminPassword';
import { mailEnabled } from '@/lib/mailer';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin login', robots: { index: false } };

export default async function LoginPage({ searchParams }) {
  if (await isLoggedIn()) redirect('/admin');
  warmDb(); // connect to the database now, so the dashboard opens fast after login
  // which "Forgot password?" options are set up
  //   link: the email reset link (also works locally without email: the link is printed in the terminal)
  const resetMethods = { link: mailEnabled() || process.env.NODE_ENV !== 'production', phone: phoneResetEnabled(), key: (await recoveryInfo()).created };
  const sp = await searchParams;
  return <AdminLogin resetMethods={resetMethods} startForgot={sp?.forgot === '1'} />;
}
