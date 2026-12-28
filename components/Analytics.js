'use client';
// Google Analytics (GA4): page views, WhatsApp clicks, call clicks and booking requests (BookingForm.js).
// Runs only on the real website address, and never in the admin area.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { track } from '@/lib/analytics';
import { site } from '@/lib/site';

export default function Analytics({ id, host }) {
  const path = usePathname();

  useEffect(() => {
    if (!id || window.location.host !== host) return;
    const admin = path.startsWith('/admin');
    window[`ga-disable-${id}`] = admin;
    if (admin) return;

    if (!window.gtag) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      document.head.appendChild(s);
      return; // Google's tag counts the first page itself when it loads; counting it here too would double it
    }

    // moving between pages does not reload the site, so count those here (the new title arrives a moment later)
    const t = setTimeout(() => {
      const page = { page_location: window.location.href, page_title: document.title };
      window.gtag('set', page);
      track('page_view', page);
    }, 400);
    return () => clearTimeout(t);
  }, [id, host, path]);

  useEffect(() => {
    // only the kind of click is sent, not the link (WhatsApp links can hold booking details)
    const onClick = (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a || window.location.pathname.startsWith('/admin')) return;
      const page_path = window.location.pathname;
      if (a.href.startsWith(`https://wa.me/${site.whatsappIntl}`)) {
        if (!a.closest('.ok-box')) track('whatsapp_click', { page_path }); // the booking itself is already counted
      } else if (a.href === `tel:+${site.phoneIntl}`) track('call_click', { page_path });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
