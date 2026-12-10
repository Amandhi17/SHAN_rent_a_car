import ResetPassword from '@/components/ResetPassword';
import { checkResetToken } from '@/lib/adminPassword';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Reset password', robots: { index: false } };

// Opened from the reset email: /admin/reset?token=…
export default async function ResetPage({ searchParams }) {
  const { token = '' } = await searchParams;
  const linkError = await checkResetToken(token).catch(() => 'Something went wrong. Please ask for a new link.');
  return <ResetPassword token={token} linkError={linkError} />;
}
