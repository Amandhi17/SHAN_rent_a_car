'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { site } from '@/lib/site';
import { strength, LEVELS, passwordRules } from '@/lib/passwordRules';
import { Car, Tag, Camera, Lock, Eye, EyeOff, Check, ArrowLeft, LogIn } from './Icons';

// The page the reset email links to: new password + confirm → done → log in.
// linkError = the link is expired / used / wrong (checked on the server first).
export default function ResetPassword({ token, linkError }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [expired, setExpired] = useState(linkError || '');
  const [done, setDone] = useState(false);

  const rules = passwordRules(pw, pw2);
  const score = strength(pw);
  const ready = rules.every(([ok]) => ok);

  async function save(e) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setErr('');
    const res = await fetch('/api/admin/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password: pw, confirm: pw2 }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      if (data.expired) return setExpired(data.error);
      return setErr(data.error || 'Could not save the new password. Please try again.');
    }
    setDone(true);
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

        <div className="al-card">
          <Image className="al-logo" src="/logo/shan-logo.png" alt={site.fullName} width={1260} height={350} sizes="340px" priority />

          {expired ? (
            <div className="fp-done">
              <div className="fp-none-ic"><Lock /></div>
              <h2 className="al-title">Link not working</h2>
              <p className="al-sub">{expired}</p>
              <Link href="/admin/login?forgot=1" className="btn btn-primary btn-block al-submit">Send a new link</Link>
              <div className="al-divider" />
              <Link href="/admin/login" className="al-back"><ArrowLeft /> Back to login</Link>
            </div>
          ) : done ? (
            <div className="fp-done">
              <div className="fp-tick"><Check /></div>
              <h2 className="al-title">Password updated</h2>
              <p className="al-sub">Your new password is saved. Log in with your mobile number and the new password.</p>
              <Link href="/admin/login" className="btn btn-primary btn-block al-submit"><LogIn /> Go to login</Link>
            </div>
          ) : (
            <form onSubmit={save}>
              <h2 className="al-title">Create New Password</h2>
              <p className="al-sub">Choose a new password for the admin portal.</p>

              <label className="al-label" htmlFor="rp-pw"><Lock /> New Password</label>
              <div className="al-pw">
                <input id="rp-pw" className="al-input" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter new password" value={pw} onChange={(e) => setPw(e.target.value)} required autoFocus />
                <button type="button" className="al-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff /> : <Eye />}</button>
              </div>
              {pw && (
                <div className={`fp-meter s${score}`} aria-live="polite">
                  <span><i /><i /><i /><i /></span>
                  <small>{LEVELS[score]}</small>
                </div>
              )}

              <label className="al-label al-gap" htmlFor="rp-pw2"><Lock /> Confirm Password</label>
              <div className="al-pw">
                <input id="rp-pw2" className="al-input" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Type it again" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
              </div>

              <ul className="fp-rules">
                {rules.map(([ok, label]) => <li key={label} className={ok ? 'ok' : ''}><i>{ok ? <Check /> : null}</i>{label}</li>)}
              </ul>

              {err && <p className="err al-err">{err}</p>}
              <button className="btn btn-primary btn-block al-submit" disabled={busy || !ready}>
                {busy ? <span className="fp-spin" aria-hidden="true" /> : <Lock />} {busy ? 'Saving…' : 'Save new password'}
              </button>
              <div className="al-divider" />
              <Link href="/admin/login" className="al-back"><ArrowLeft /> Back to login</Link>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
