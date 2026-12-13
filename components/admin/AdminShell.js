'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { site } from '@/lib/site';
import { Home, Car, Calendar, Users, Tag, Cog, LogOut, Bell, Menu, X, Receipt, BarChart } from '../Icons';
import IdleLogout from './IdleLogout';

const nav = [
  ['/admin', 'Dashboard', Home],
  ['/admin/cars', 'Vehicles', Car],
  ['/admin/bookings', 'Bookings', Calendar, 'pending'],
  ['/admin/customers', 'Customers', Users],
  ['/admin/expenses', 'Expenses', Receipt],
  ['/admin/reports', 'Income report', BarChart],
  ['/admin/pricing', 'Pricing', Tag],
  ['/admin/settings', 'Settings', Cog],
];

export default function AdminShell({ counts, children }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => setOpen(false), [path]);

  // login page (or logged out): no sidebar
  if (!counts || path === '/admin/login' || path === '/admin/reset') return children;

  const isActive = (href) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  const alerts = counts.pending || 0;

  return (
    <div className="adm">
      <aside className={`adm-side ${open ? 'open' : ''}`}>
        <div className="adm-brand">
          <Link href="/admin" aria-label="Dashboard">
            <Image src="/logo/shan-logo-header.png" alt={site.fullName} width={1256} height={295} sizes="200px" priority />
          </Link>
          <button className="adm-icon-btn adm-close" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
        </div>
        <nav className="adm-nav">
          {nav.map(([href, label, Icon, count]) => (
            <Link key={href} href={href} className={isActive(href) ? 'on' : ''}>
              <Icon /> <span>{label}</span>
              {count && counts[count] > 0 && <em className="adm-count">{counts[count]}</em>}
            </Link>
          ))}
        </nav>
        {/* a plain form post: the server clears the login cookie and sends the browser straight to the home page */}
        <form action="/api/admin/logout" method="post" onSubmit={() => setBusy(true)} className="adm-logout-form">
          <button className="adm-logout" disabled={busy}><LogOut /> {busy ? 'Logging out…' : 'Logout'}</button>
        </form>
      </aside>
      {open && <div className="adm-scrim" onClick={() => setOpen(false)} />}

      <div className="adm-main">
        <header className="adm-top">
          <button className="adm-icon-btn adm-menu" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <div className="adm-top-right">
            <Link href="/admin/bookings?status=pending" className="adm-icon-btn adm-bell" aria-label={`${alerts} new`}>
              <Bell />{alerts > 0 && <i>{alerts > 9 ? '9+' : alerts}</i>}
            </Link>
            <div className="adm-user">
              <span className="adm-avatar">A</span>
              <span className="adm-user-txt"><b>Admin</b><small>Administrator</small></span>
            </div>
          </div>
        </header>
        <main className="adm-content">{children}</main>
      </div>
      <IdleLogout />
    </div>
  );
}
