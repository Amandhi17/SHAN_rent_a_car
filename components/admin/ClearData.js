'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash, Download } from '../Icons';

// Settings → Clear test data: deletes test bookings, expenses and invoice numbers before going
// live. Cars, prices, rates and the admin login stay. Needs a backup download, the password
// and the word DELETE.
export default function ClearData({ counts }) {
  const router = useRouter();
  const [pick, setPick] = useState({ bookings: true, expenses: true, invoices: true });
  const [saved, setSaved] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const toggle = (k) => setPick((p) => ({ ...p, [k]: !p[k] }));
  const any = pick.bookings || pick.expenses || pick.invoices;
  const ready = saved && any && password && confirm.trim().toUpperCase() === 'DELETE';

  async function run(e) {
    e.preventDefault();
    if (!ready) return;
    if (!window.confirm('Delete the selected data for good? This cannot be undone.')) return;
    setBusy(true);
    setMsg({ ok: '', err: '' });
    const res = await fetch('/api/admin/cleanup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...pick, password, confirm }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: '', err: data.error || 'Could not delete. Please try again.' });
    const d = data.done || {};
    setMsg({ ok: `Done. Deleted ${d.bookings || 0} bookings and ${d.expenses || 0} expenses${d.invoices ? ', and invoice numbers start again from 0001' : ''}.`, err: '' });
    setPassword('');
    setConfirm('');
    router.refresh();
  }

  return (
    <form className="adm-card adm-panel clr-card" onSubmit={run}>
      <div className="clr-head">
        <span className="clr-ic"><Trash /></span>
        <div>
          <h2>Clear test data</h2>
          <p>Use this once before the website goes live. Your cars, prices, extra-charge rates and admin login are <b>not</b> touched.</p>
        </div>
      </div>

      <div className="clr-picks">
        <label className={pick.bookings ? 'on' : ''}><input type="checkbox" checked={pick.bookings} onChange={() => toggle('bookings')} /><span><b>Bookings ({counts.bookings})</b><small>With their payments, extra charges and invoices. Customers, dashboard and income are worked out from these, so they start from zero.</small></span></label>
        <label className={pick.expenses ? 'on' : ''}><input type="checkbox" checked={pick.expenses} onChange={() => toggle('expenses')} /><span><b>Expenses ({counts.expenses})</b><small>Everything on the Expenses page.</small></span></label>
        <label className={pick.invoices ? 'on' : ''}><input type="checkbox" checked={pick.invoices} onChange={() => toggle('invoices')} /><span><b>Invoice numbers</b><small>The next invoice starts again from 0001.</small></span></label>
      </div>

      <ol className="clr-steps">
        <li>
          <span>Download a backup first (in case you need something back).</span>
          <a className="btn btn-ghost btn-sm" href="/api/admin/cleanup" download onClick={() => setSaved(true)}><Download /> Download backup</a>
          {saved && <em className="clr-done">✓ Backup downloaded</em>}
        </li>
        <li>
          <span>Type your admin password and the word <b>DELETE</b>.</span>
          <div className="clr-inputs">
            <input className="input" type="password" autoComplete="current-password" placeholder="Admin password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <input className="input" placeholder="Type DELETE" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
        </li>
      </ol>

      {msg.err && <p className="err">{msg.err}</p>}
      {msg.ok && <p className="admin-ok">{msg.ok}</p>}
      <button className="btn clr-btn" disabled={!ready || busy}><Trash /> {busy ? 'Deleting…' : 'Delete selected data'}</button>
      {!saved && <small className="adm-muted clr-note">Download the backup to turn on the delete button.</small>}
    </form>
  );
}
