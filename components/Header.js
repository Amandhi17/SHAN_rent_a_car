'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { site } from '@/lib/site';
import { Menu, Phone, Pin, User, Calendar } from './Icons';

const links = [
  ['/', 'Home'],
  ['/fleet', 'Our Cars'],
  ['/#with-driver', 'With Driver'],
  ['/#faq', 'FAQ'],
  ['/contact', 'Contact'],
];

// Brand logo. "header" = car + name (compact), "full" = with the "Find what you need" tagline.
export function Logo({ variant = 'header' }) {
  const full = variant === 'full';
  return (
    <Link href="/" className={`logo${full ? ' logo-full' : ''}`} aria-label={`${site.fullName} home`}>
      <Image
        src={full ? '/logo/shan-logo.png' : '/logo/shan-logo-header.png'}
        alt={site.fullName}
        width={full ? 1260 : 1256}
        height={full ? 350 : 295}
        sizes={full ? '280px' : '240px'}
        priority={!full}
      />
    </Link>
  );
}

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href) => (href === '/' ? path === '/' : href.startsWith('/') && !href.includes('#') && path.startsWith(href));

  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <span className="tb-item"><Pin /> Self-drive &amp; with-driver car hire in Kurunegala</span>
          <a className="tb-item tb-phone" href={`tel:+${site.phoneIntl}`}><Phone /> <span className="hide-xs">{site.whatsapp === site.phone ? 'Call or WhatsApp' : 'Call us'}</span> <b>{site.phone}</b></a>
        </div>
      </div>
      <header className="header">
        <div className="wrap">
          <Logo />
          <nav className="nav">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className={isActive(href) ? 'active' : ''}>{label}</Link>
            ))}
          </nav>
          <span className="nav-sep" aria-hidden="true" />
          <Link href="/admin/login" prefetch={false} className={`btn btn-outline btn-login ${path.startsWith('/admin') ? 'active' : ''}`}><User /> Login</Link>
          <Link href="/book" className="btn btn-primary btn-book"><Calendar /> Book a Car</Link>
          <button className="menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu /></button>
        </div>
        <div className={`mobile-nav ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          {links.map(([href, label]) => <Link key={href} href={href} className={isActive(href) ? 'active' : ''}>{label}</Link>)}
          <Link href="/admin/login" prefetch={false}>Admin login</Link>
          <Link href="/book" className="btn btn-primary" style={{ display: 'inline-flex', marginTop: 8 }}><Calendar /> Book a Car</Link>
        </div>
      </header>
    </>
  );
}
