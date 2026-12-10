'use client';
import { useEffect, useState } from 'react';
import { site } from '@/lib/site';
import { strength, LEVELS, passwordRules, formatKey, downloadKey } from '@/lib/passwordRules';
import { Phone, Mail, Lock, Eye, EyeOff, ArrowLeft, Check, Shield, Key, Download } from './Icons';

const codes = ['+94', '+91', '+971', '+974', '+966', '+44', '+61', '+1'];
const fullPhone = (cc, phone) => cc + phone.replace(/\D/g, '').replace(/^0+/, '');
const post = async (url, body) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  return { ok: !!res?.ok, data };
};

// "Forgot password?"
//   link  (main): email address → reset link in the email → /admin/reset page
//   phone (only until email is set up): phone number → new password twice
//   key   (fallback): phone number + recovery key → new password twice
export default function ForgotPassword({ methods = { link: true }, initialCc = '+94', initialPhone = '', onBack, onDone }) {
  const method = methods.link ? 'link' : methods.phone ? 'phone' : methods.key ? 'key' : 'none';
  const [step, setStep] = useState('verify');
  const [email, setEmail] = useState('');
  const [cc, setCc] = useState(initialCc);
  const [phone, setPhone] = useState(initialPhone);
  const [key, setKey] = useState('');
  const [devNote, setDevNote] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);
  const [newKey, setNewKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // ---- email link ----
  async function sendLink(e) {
    e?.preventDefault();
    setErr('');
    setBusy(true);
    const { ok, data } = await post('/api/admin/forgot', { email });
    setBusy(false);
    if (!ok) {
      if (data.wait) setWait(data.wait);
      return setErr(data.error || 'Could not send the email. Please try again.');
    }
    setDevNote(data.devNote || '');
    setWait(60);
    setStep('sent');
  }

  // ---- phone / recovery key ----
  async function verify(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const { ok, data } = method === 'phone'
      ? await post('/api/admin/phone-reset', { action: 'check', phone: fullPhone(cc, phone) })
      : await post('/api/admin/recovery', { action: 'check', phone: fullPhone(cc, phone), key });
    setBusy(false);
    if (!ok) return setErr(data.error || 'Please check the details and try again.');
    setStep('password');
  }

  const score = strength(pw);
  const rules = passwordRules(pw, pw2);
  const ready = rules.every(([ok]) => ok);

  async function reset(e) {
    e.preventDefault();
    if (!ready) return;
    setErr('');
    setBusy(true);
    const { ok, data } = method === 'phone'
      ? await post('/api/admin/phone-reset', { action: 'reset', phone: fullPhone(cc, phone), password: pw, confirm: pw2 })
      : await post('/api/admin/recovery', { action: 'reset', phone: fullPhone(cc, phone), key, password: pw, confirm: pw2 });
    setBusy(false);
    if (!ok) return setErr(data.error || 'Could not change the password. Please try again.');
    setNewKey(data.newKey || '');
    setStep('done');
  }

  async function copyKey() {
    try { await navigator.clipboard.writeText(newKey); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ }
  }

  const labels = method === 'link' ? ['Email', 'Inbox', 'New password'] : ['Verify', 'New password', 'Done'];
  const stepNo = step === 'verify' ? 1 : step === 'sent' || step === 'password' ? 2 : 3;

  return (
    <div className="fp">
      {method !== 'none' && (
        <ol className="fp-steps" aria-label="Steps">
          {labels.map((label, i) => {
            const isDone = i + 1 < stepNo || (step === 'done' && i === 2);
            return (
              <li key={label} className={isDone ? 'done' : i + 1 === stepNo ? 'on' : ''}>
                <i>{isDone ? <Check /> : i + 1}</i><span>{label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {method === 'none' && (
        <div className="fp-none">
          <div className="fp-none-ic"><Lock /></div>
          <h2 className="al-title">Reset Password</h2>
          <p className="al-sub">Password reset is not set up for this website yet. Please contact your website developer.</p>
          <button type="button" className="btn btn-primary btn-block al-submit" onClick={onBack}><ArrowLeft /> Back to login</button>
        </div>
      )}

      {/* ---------- email link ---------- */}
      {method === 'link' && step === 'verify' && (
        <form onSubmit={sendLink}>
          <h2 className="al-title">Forgot Password?</h2>
          <p className="al-sub">Enter the email address registered to this account. We&apos;ll send you a link to reset your password.</p>
          <label className="al-label" htmlFor="fp-email"><Mail /> Email Address</label>
          <input id="fp-email" className="al-input fp-email" type="email" inputMode="email" autoComplete="email" placeholder="Enter your email address" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          {err && <p className="err al-err">{err}</p>}
          <button className="btn btn-primary btn-block al-submit" disabled={busy || wait > 0 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}>
            {busy ? <span className="fp-spin" aria-hidden="true" /> : <Mail />} {busy ? 'Sending…' : wait > 0 ? `Try again in ${wait}s` : 'Send reset link'}
          </button>
        </form>
      )}

      {method === 'link' && step === 'sent' && (
        <div className="fp-done">
          <div className="fp-mailic"><Mail /></div>
          <h2 className="al-title">Check your email</h2>
          <p className="al-sub">If <b className="fp-mail">{email.trim()}</b> is the account email, we&apos;ve sent a password reset link to it. The link expires in 30 minutes.</p>
          {devNote && <p className="fp-dev">{devNote}</p>}
          <ul className="fp-howto fp-tips">
            <li><i>1</i><span>Open the email from <b>{site.fullName}</b>.</span></li>
            <li><i>2</i><span>Click <b>Reset password</b> and choose a new password.</span></li>
          </ul>
          <div className="fp-resend">
            <span>Not in your inbox? Check Spam.</span>
            <button type="button" onClick={() => sendLink()} disabled={wait > 0 || busy}>{wait > 0 ? `Resend in ${wait}s` : 'Resend link'}</button>
          </div>
          {err && <p className="err al-err">{err}</p>}
          <button type="button" className="fp-link" onClick={() => { setStep('verify'); setErr(''); setWait(0); }}>Use a different email</button>
        </div>
      )}

      {/* ---------- phone number / recovery key ---------- */}
      {method !== 'link' && method !== 'none' && step === 'verify' && (
        <form onSubmit={verify}>
          <h2 className="al-title">Reset Password</h2>
          <p className="al-sub">
            {method === 'phone'
              ? <>Enter the admin phone number to choose a new password.</>
              : <>Enter the admin phone number and the <b>recovery key</b> you saved (it starts with SHAN-).</>}
          </p>
          <label className="al-label" htmlFor="fp-phone"><Phone /> Phone Number</label>
          <div className="al-phone">
            <select className="al-cc" aria-label="Country code" value={cc} onChange={(e) => setCc(e.target.value)}>
              {codes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <span className="al-phone-sep" aria-hidden="true" />
            <input id="fp-phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="Enter phone number" value={phone} onChange={(e) => setPhone(e.target.value)} required autoFocus />
          </div>
          {method === 'key' && (
            <>
              <label className="al-label al-gap" htmlFor="fp-key"><Key /> Recovery key</label>
              <input id="fp-key" className="al-input fp-key-input" placeholder="SHAN-XXXX-XXXX-XXXX-XXXX" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(formatKey(e.target.value))} required />
            </>
          )}
          {err && <p className="err al-err">{err}</p>}
          <button className="btn btn-primary btn-block al-submit" disabled={busy || phone.replace(/\D/g, '').length < 7 || (method === 'key' && key.replace(/[^A-Z0-9]/g, '').length < 20)}>
            {busy ? <span className="fp-spin" aria-hidden="true" /> : <Shield />} {busy ? 'Checking…' : 'Continue'}
          </button>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={reset}>
          <h2 className="al-title">Create New Password</h2>
          <p className="al-sub"><span className="fp-verified"><Check /> {method === 'phone' ? 'Phone number confirmed' : 'Recovery key accepted'}</span></p>
          <label className="al-label" htmlFor="fp-pw"><Lock /> New Password</label>
          <div className="al-pw">
            <input id="fp-pw" className="al-input" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Enter new password" value={pw} onChange={(e) => setPw(e.target.value)} required autoFocus />
            <button type="button" className="al-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff /> : <Eye />}</button>
          </div>
          {pw && (
            <div className={`fp-meter s${score}`} aria-live="polite">
              <span><i /><i /><i /><i /></span>
              <small>{LEVELS[score]}</small>
            </div>
          )}
          <label className="al-label al-gap" htmlFor="fp-pw2"><Lock /> Confirm Password</label>
          <div className="al-pw">
            <input id="fp-pw2" className="al-input" type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Type it again" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          </div>
          <ul className="fp-rules">
            {rules.map(([ok, label]) => <li key={label} className={ok ? 'ok' : ''}><i>{ok ? <Check /> : null}</i>{label}</li>)}
          </ul>
          {err && <p className="err al-err">{err}</p>}
          <button className="btn btn-primary btn-block al-submit" disabled={busy || !ready}>
            {busy ? <span className="fp-spin" aria-hidden="true" /> : <Lock />} {busy ? 'Saving…' : 'Save new password'}
          </button>
          <button type="button" className="fp-link" onClick={() => { setStep('verify'); setErr(''); }}>Go back</button>
        </form>
      )}

      {step === 'done' && (
        <div className="fp-done">
          <div className="fp-tick"><Check /></div>
          <h2 className="al-title">Password updated</h2>
          <p className="al-sub">Your new password is saved. Log in with your mobile number and the new password.</p>
          {newKey && (
            <div className="fp-newkey">
              <b><Key /> Save your new recovery key</b>
              <p>Your old key no longer works. Keep this one somewhere safe.</p>
              <code>{newKey}</code>
              <div className="fp-newkey-btns">
                <button type="button" onClick={copyKey}>{copied ? <><Check /> Copied</> : 'Copy'}</button>
                <button type="button" onClick={() => downloadKey(newKey, site.fullName)}><Download /> Download</button>
              </div>
              <label className="al-check fp-saved">
                <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
                <span>I have saved my new recovery key</span>
              </label>
            </div>
          )}
          <button type="button" className="btn btn-primary btn-block al-submit" disabled={newKey && !saved} onClick={() => onDone(phone, cc)}>Log in with new password</button>
        </div>
      )}

      {step !== 'done' && method !== 'none' && (
        <>
          <div className="al-divider" />
          <button type="button" className="al-back fp-back" onClick={onBack}><ArrowLeft /> Back to login</button>
        </>
      )}
    </div>
  );
}
