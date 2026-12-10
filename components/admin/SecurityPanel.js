'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { site } from '@/lib/site';
import { strength, LEVELS, passwordRules, downloadKey } from '@/lib/passwordRules';
import { Card } from './ui';
import { Lock, Key, Eye, EyeOff, Check, Download, Shield } from '../Icons';

const post = async (url, body) => {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  return { ok: !!res?.ok, status: res?.status, data };
};
const nice = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Colombo', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) : '');

// Settings → Change password + Recovery key
export default function SecurityPanel({ passwordChangedAt, recovery }) {
  return (
    <div className="adm-grid two adm-sec-row">
      <ChangePassword changedAt={passwordChangedAt} />
      <RecoveryKey recovery={recovery} />
    </div>
  );
}

export function ChangePassword({ changedAt }) {
  const router = useRouter();
  const [f, setF] = useState({ current: '', pw: '', pw2: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const rules = passwordRules(f.pw, f.pw2);
  const score = strength(f.pw);
  const ready = f.current && rules.every(([ok]) => ok);

  async function save(e) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setMsg({ ok: '', err: '' });
    const { ok, data } = await post('/api/admin/password', { current: f.current, password: f.pw, confirm: f.pw2 });
    setBusy(false);
    if (!ok) return setMsg({ ok: '', err: data.error || 'Could not change the password.' });
    setF({ current: '', pw: '', pw2: '' });
    setMsg({ ok: 'Password changed. Other devices have been logged out — you stay logged in here.', err: '' });
    router.refresh();
  }

  return (
    <Card title="Change password" icon={Lock}>
      <p className="adm-muted adm-sec-intro">{changedAt ? `Last changed ${nice(changedAt)}.` : 'Choose a password that only you know.'}</p>
      <form onSubmit={save} className="adm-sec-form">
        <label className="lbl" htmlFor="cp-cur">Current password</label>
        <div className="adm-pwbox">
          <input id="cp-cur" className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={f.current} onChange={set('current')} required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide passwords' : 'Show passwords'}>{show ? <EyeOff /> : <Eye />}</button>
        </div>
        <div className="form-grid">
          <div>
            <label className="lbl" htmlFor="cp-new">New password</label>
            <input id="cp-new" className="input" type={show ? 'text' : 'password'} autoComplete="new-password" value={f.pw} onChange={set('pw')} required />
          </div>
          <div>
            <label className="lbl" htmlFor="cp-new2">Confirm new password</label>
            <input id="cp-new2" className="input" type={show ? 'text' : 'password'} autoComplete="new-password" value={f.pw2} onChange={set('pw2')} required />
          </div>
        </div>
        {f.pw && (
          <div className={`fp-meter s${score}`}>
            <span><i /><i /><i /><i /></span>
            <small>{LEVELS[score]}</small>
          </div>
        )}
        <ul className="fp-rules adm-rules">
          {rules.map(([ok, label]) => <li key={label} className={ok ? 'ok' : ''}><i>{ok ? <Check /> : null}</i>{label}</li>)}
        </ul>
        {msg.err && <p className="err">{msg.err}</p>}
        {msg.ok && <p className="admin-ok">{msg.ok}</p>}
        <button className="btn btn-primary btn-sm" disabled={busy || !ready}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
    </Card>
  );
}

export function RecoveryKey({ recovery }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const { ok, data } = await post('/api/admin/recovery-key', { password: pw });
    setBusy(false);
    if (!ok) return setErr(data.error || 'Could not create the key.');
    setKey(data.key);
    setPw('');
    setAsking(false);
    setSaved(false);
  }

  async function copy() {
    try { await navigator.clipboard.writeText(key); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ }
  }

  function print() {
    const w = window.open('', '_blank', 'width=640,height=520');
    if (!w) return;
    w.document.write(`<!doctype html><title>Recovery key</title><body style="font-family:Arial,sans-serif;padding:40px;color:#111">
      <h2 style="margin:0 0 4px">${site.fullName}</h2><div style="color:#666;margin-bottom:28px">Admin recovery key</div>
      <div style="font:700 26px monospace;letter-spacing:2px;padding:18px 20px;border:2px dashed #e11d2a;border-radius:10px;text-align:center">${key}</div>
      <p style="margin-top:24px;line-height:1.6">If you forget the admin password: <b>Admin login → Forgot password?</b> → enter the phone number and this key.<br>The key works once. After using it you get a new key.</p>
      <p style="color:#666">Printed ${nice(new Date().toISOString())}. Keep this paper somewhere safe.</p>
      <script>window.onload=()=>{window.print()}</script></body>`);
    w.document.close();
  }

  function done() {
    setKey('');
    router.refresh();
  }

  return (
    <Card title="Recovery key" icon={Key}>
      <div className={`adm-rk-status ${recovery.created ? 'ok' : 'warn'}`}>
        <span className="ic">{recovery.created ? <Check /> : <Shield />}</span>
        <div>
          <b>{recovery.created ? 'Recovery key is set up' : 'No recovery key yet'}</b>
          <small>{recovery.created ? `Created ${nice(recovery.createdAt)}` : 'Create one now so you can reset the password if you forget it.'}</small>
        </div>
      </div>
      <p className="adm-muted adm-sec-intro">If you forget the password, go to <b>Admin login → Forgot password?</b> and enter the phone number and this key. No email or SMS needed. Each key works once.</p>

      {key ? (
        <div className="adm-rk-show">
          <small>Your recovery key — shown only once</small>
          <code>{key}</code>
          <div className="adm-rk-btns">
            <button type="button" className="adm-act" onClick={copy}>{copied ? <><Check /> Copied</> : 'Copy'}</button>
            <button type="button" className="adm-act" onClick={() => downloadKey(key, site.fullName)}><Download /> Download</button>
            <button type="button" className="adm-act" onClick={print}>Print</button>
          </div>
          <label className="adm-rk-check">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
            <span>I have saved this key somewhere safe</span>
          </label>
          <button type="button" className="btn btn-primary btn-sm" disabled={!saved} onClick={done}>Done</button>
        </div>
      ) : asking ? (
        <form onSubmit={create} className="adm-sec-form">
          <label className="lbl" htmlFor="rk-pw">Enter your current password to {recovery.created ? 'make a new key' : 'create the key'}</label>
          <input id="rk-pw" className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required autoFocus />
          {recovery.created && <p className="adm-rk-warn">Your old key will stop working.</p>}
          {err && <p className="err">{err}</p>}
          <div className="adm-rk-btns">
            <button className="btn btn-primary btn-sm" disabled={busy || !pw}>{busy ? 'Creating…' : recovery.created ? 'Make new key' : 'Create key'}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setAsking(false); setErr(''); setPw(''); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={`btn btn-sm ${recovery.created ? 'btn-ghost' : 'btn-primary'}`} onClick={() => setAsking(true)}>
          <Key /> {recovery.created ? 'Make a new key' : 'Create recovery key'}
        </button>
      )}
    </Card>
  );
}
