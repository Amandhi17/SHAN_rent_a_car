'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { site } from '@/lib/site';
import { Car, Tag, Camera, Phone, Lock, Eye, EyeOff, LogIn, ArrowLeft, Check } from './Icons';
import ForgotPassword from './ForgotPassword';

const codes = ['+94', '+91', '+971', '+974', '+966', '+44', '+61', '+1'];

export default function AdminLogin({ resetMethods, startForgot = false, timedOut = false, idleMinutes = 30 }) {
  const [cc, setCc] = useState('+94');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [forgot, setForgot] = useState(startForgot);
  const [busy, setBusy] = useState(false); // false | 'check' | 'open'
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');

  // Get the dashboard ready in the background while the admin types
  useEffect(() => {
    fetch('/admin', { redirect: 'manual', cache: 'no-store' }).catch(() => {});
  }, []);

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy('check');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // e.g. +94 + 0716259621 → +94716259621 (the leading 0 of a local number is dropped)
      body: JSON.stringify({ phone: cc + phone.replace(/\D/g, '').replace(/^0+/, ''), password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      setBusy(false);
      setErr(data.error || 'Could not log in. Please try again.');
      return;
    }
    setBusy('open');
    // one full load of the dashboard (with the new login cookie)
    window.location.replace('/admin');
  }

  return (
    <section className="al">
      <div className="al-bg" aria-hidden="true">
        <svg className="al-hills" viewBox="0 0 1600 300" preserveAspectRatio="none">
          <path d="M0 210 L120 150 L230 185 L360 110 L470 160 L600 95 L720 150 L830 120 L960 175 L1080 105 L1210 150 L1330 115 L1460 165 L1600 125 L1600 300 L0 300Z" fill="#1a1c21" />
          <path d="M0 250 L160 205 L300 235 L450 190 L610 230 L780 185 L930 225 L1100 195 L1260 230 L1420 200 L1600 225 L1600 300 L0 300Z" fill="#111215" />
        </svg>
        <span className="al-slash al-slash-1" />
        <span className="al-slash al-slash-2" />
        <span className="al-slash al-slash-3" />
        <div className="al-car">
          <Image src="/login-car.jpg" alt="" fill priority sizes="(max-width: 900px) 100vw, 46vw" />
        </div>
      </div>

      <div className="al-grid">
        <div className="al-intro">
          <p className="hero-kicker">{site.fullName} <span /></p>
          <h1>Admin <em>Portal</em></h1>
          <p className="al-lead">Manage your cars, prices and photos from one place.</p>
          <ul className="al-feats">
            <li><Car /> Vehicles</li>
            <li><Tag /> Prices</li>
            <li><Camera /> Photos</li>
          </ul>
        </div>

        {forgot ? (
          <div className="al-card">
            <Image className="al-logo" src="/logo/shan-logo.png" alt={site.fullName} width={1260} height={350} sizes="340px" priority />
            <ForgotPassword
              methods={resetMethods}
              initialCc={cc}
              initialPhone={phone}
              onBack={() => setForgot(false)}
              onDone={(p, c) => { setForgot(false); setPhone(p); setCc(c); setPassword(''); setErr(''); setNotice('Password changed. Log in with your new password.'); }}
            />
          </div>
        ) : (
        <form className="al-card" onSubmit={submit}>
          <Image className="al-logo" src="/logo/shan-logo.png" alt={site.fullName} width={1260} height={350} sizes="340px" priority />
          <h2 className="al-title">Admin Login</h2>
          <p className="al-sub">Access your rental management system.</p>
          {timedOut && (
            <p className="al-info" role="status">
              <Lock /> For your safety you were logged out after {idleMinutes} minutes with no activity. Please log in again.
            </p>
          )}

          <label className="al-label" htmlFor="phone"><Phone /> Phone Number</label>
          <div className="al-phone">
            <select className="al-cc" aria-label="Country code" value={cc} onChange={(e) => setCc(e.target.value)}>
              {codes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <span className="al-phone-sep" aria-hidden="true" />
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="Enter phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              autoFocus
            />
          </div>

          <label className="al-label al-gap" htmlFor="pw"><Lock /> Password</label>
          <div className="al-pw">
            <input
              id="pw"
              className="al-input"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="button" className="al-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>

          <div className="al-row">
            <span className="al-safe"><Lock /> Auto logout after {idleMinutes} min of no activity</span>
            <button type="button" className="al-forgot" onClick={() => { setForgot(true); setErr(''); setNotice(''); }}>Forgot password?</button>
          </div>
          {notice && <p className="al-ok"><Check /> {notice}</p>}
          {err && <p className="err al-err">{err}</p>}

          <button className="btn btn-primary btn-block al-submit" disabled={busy || !password || phone.replace(/\D/g, '').length < 7}>
            <LogIn /> {busy === 'open' ? 'Opening dashboard…' : busy ? 'Checking…' : 'Log In'}
          </button>

          <div className="al-divider" />
          <Link href="/" className="al-back"><ArrowLeft /> Back to Website</Link>
        </form>
        )}
      </div>
    </section>
  );
}
