import './admin.css';
import AdminShell from '@/components/admin/AdminShell';
import { isLoggedIn } from '@/lib/auth';
import { adminCounts } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false } };

// Wraps every /admin page. The login page is shown on its own (no sidebar).
export default async function AdminLayout({ children }) {
  const loggedIn = await isLoggedIn();
  const counts = loggedIn ? await adminCounts() : null;
  return <AdminShell counts={counts}>{children}</AdminShell>;
}
