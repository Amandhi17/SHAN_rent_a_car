'use client';
import { useEffect, useRef, useState } from 'react';
import { IDLE_MINUTES } from '@/lib/idle';
import { Lock } from '../Icons';

// Auto logout for the admin portal.
// - Any mouse, keyboard, scroll or touch activity counts as "active".
// - While active, the server login is renewed at most once a minute (/api/admin/session).
// - After IDLE_MINUTES with no activity in any admin tab, every tab logs out and shows the login page.
// - A warning with a "Stay logged in" button shows for the last minute.
const IDLE = IDLE_MINUTES * 60_000;
const WARN = 60_000;
const PING_EVERY = 60_000;
const ACTIVE_KEY = 'shan_admin_active'; // last activity time, shared by all admin tabs
const LOGOUT_KEY = 'shan_admin_logout'; // tells the other tabs to log out too
const EVENTS = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'scroll'];

const readTime = () => {
  try {
    return Number(localStorage.getItem(ACTIVE_KEY)) || 0;
  } catch {
    return 0;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {}
};

export default function IdleLogout() {
  const [left, setLeft] = useState(null); // seconds left, while the warning shows
  const stay = useRef(() => {});

  useEffect(() => {
    let last = Date.now();
    let lastPing = 0;
    let gone = false;

    const logout = (tellOthers = true) => {
      if (gone) return;
      gone = true;
      if (tellOthers) save(LOGOUT_KEY, Date.now());
      // the logout route clears the login cookie, then opens the login page with a short note
      window.location.replace(`/api/admin/logout?next=${encodeURIComponent('/admin/login?timeout=1')}`);
    };

    const ping = () => {
      lastPing = Date.now();
      fetch('/api/admin/session', { method: 'POST', cache: 'no-store' })
        .then((r) => r.status === 401 && logout())
        .catch(() => {}); // offline: try again with the next activity
    };

    const active = () => {
      const now = Date.now();
      last = now;
      if (now - readTime() > 5000) save(ACTIVE_KEY, now);
      if (now - lastPing >= PING_EVERY) ping();
    };
    stay.current = () => {
      lastPing = 0; // renew straight away
      active();
      setLeft(null);
    };

    const check = () => {
      if (gone) return;
      const idle = Date.now() - Math.max(last, readTime());
      if (idle >= IDLE) return logout();
      setLeft(idle >= IDLE - WARN ? Math.max(1, Math.ceil((IDLE - idle) / 1000)) : null);
    };

    const onStorage = (e) => {
      if (e.key === LOGOUT_KEY && e.newValue) logout(false);
    };
    const onVisible = () => document.visibilityState === 'visible' && check();
    // coming back with the browser's Back button can show an old copy of the page: load it fresh
    const onShow = (e) => e.persisted && window.location.reload();

    active();
    const timer = setInterval(check, 1000);
    EVENTS.forEach((ev) => window.addEventListener(ev, active, { passive: true, capture: true }));
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onShow);
    return () => {
      clearInterval(timer);
      EVENTS.forEach((ev) => window.removeEventListener(ev, active, { capture: true }));
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  if (left === null) return null;
  return (
    <div className="adm-idle-bg" role="alertdialog" aria-modal="true" aria-labelledby="adm-idle-t" aria-describedby="adm-idle-d">
      <div className="adm-idle">
        <span className="adm-idle-icon"><Lock /></span>
        <h3 id="adm-idle-t">Are you still there?</h3>
        <p id="adm-idle-d">
          For your safety you will be logged out in <b className="num">{left}</b> second{left === 1 ? '' : 's'}.
        </p>
        <button type="button" className="btn btn-primary btn-block" onClick={() => stay.current()} autoFocus>
          Stay logged in
        </button>
      </div>
    </div>
  );
}
