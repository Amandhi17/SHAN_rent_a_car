'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AdminBar() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <div className="admin-bar">
      <span className="admin-pill">● Logged in as admin</span>
      <div style={{ display: 'flex', gap: 8 }}>
        <Link href="/fleet" className="btn btn-ghost" target="_blank">View website ↗</Link>
        <button className="btn btn-dark" onClick={logout} disabled={busy}>{busy ? 'Logging out…' : 'Log out'}</button>
      </div>
    </div>
  );
}
