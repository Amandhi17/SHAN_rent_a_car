'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatLKR } from '@/lib/pricing';
import { EXPENSE_CATEGORIES, CATEGORY_LABEL, PAY_METHODS } from '@/lib/finance';
import { Search, Pencil, Trash, Receipt, Calendar, Wallet, Tag, Plus, BarChart, X, Car } from '../Icons';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (key) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
const shiftMonth = (key, n) => {
  const d = new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
const niceDay = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const blank = (today) => ({ date: today, amount: '', category: '', method: 'Cash', car: '', note: '' });
const sum = (rows) => rows.reduce((s, x) => s + (Number(x.amount) || 0), 0);

export default function ExpensesAdmin({ initial, cars, today }) {
  const [rows, setRows] = useState(initial);
  const [form, setForm] = useState(blank(today));
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const [month, setMonth] = useState(today.slice(0, 7));
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');

  const thisMonth = today.slice(0, 7);
  const stats = useMemo(() => {
    const m = rows.filter((x) => x.date.startsWith(thisMonth));
    const byCat = {};
    for (const x of m) byCat[x.category] = (byCat[x.category] || 0) + x.amount;
    const top = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
    return {
      today: sum(rows.filter((x) => x.date === today)),
      month: sum(m),
      year: sum(rows.filter((x) => x.date.startsWith(today.slice(0, 4)))),
      top: top ? { label: CATEGORY_LABEL[top[0]], value: top[1] } : null,
    };
  }, [rows, today, thisMonth]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((x) => month === 'all' || x.date.startsWith(month))
      .filter((x) => cat === 'all' || x.category === cat)
      .filter((x) => !s || [x.note, x.carName, CATEGORY_LABEL[x.category], x.method, String(x.amount)].join(' ').toLowerCase().includes(s))
      .sort((a, b) => (a.date === b.date ? String(b.createdAt).localeCompare(String(a.createdAt)) : a.date < b.date ? 1 : -1));
  }, [rows, month, cat, q]);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e })); setMsg({ ok: '', err: '' }); };

  async function save(e) {
    e.preventDefault();
    if (!form.category) return setMsg({ ok: '', err: 'Please choose a category.' });
    setBusy(true);
    setMsg({ ok: '', err: '' });
    const res = await fetch('/api/admin/expenses', { method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, id: editing || undefined }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setMsg({ ok: '', err: data.error || 'Could not save. Please try again.' });
    const x = data.expense;
    setRows((all) => (editing ? all.map((r) => (r.id === x.id ? x : r)) : [x, ...all]));
    setMsg({ ok: `${editing ? 'Updated' : 'Added'}: ${CATEGORY_LABEL[x.category]} · ${formatLKR(x.amount)}`, err: '' });
    setEditing(null);
    setForm({ ...blank(today), date: x.date, method: x.method });
    if (month !== 'all' && !x.date.startsWith(month)) setMonth(x.date.slice(0, 7));
  }

  function edit(x) {
    setEditing(x.id);
    setForm({ date: x.date, amount: String(x.amount), category: x.category, method: x.method || 'Cash', car: x.car || '', note: x.note || '' });
    setMsg({ ok: '', err: '' });
    if (typeof window !== 'undefined' && window.innerWidth < 1100) document.getElementById('exp-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelEdit() {
    setEditing(null);
    setForm(blank(today));
    setMsg({ ok: '', err: '' });
  }

  async function del(x) {
    if (!confirm(`Delete this expense?\n\n${CATEGORY_LABEL[x.category]} · ${formatLKR(x.amount)} · ${niceDay(x.date)}`)) return;
    const res = await fetch('/api/admin/expenses', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: x.id }) }).catch(() => null);
    if (!res || !res.ok) return setMsg({ ok: '', err: 'Could not delete. Please try again.' });
    setRows((all) => all.filter((r) => r.id !== x.id));
    if (editing === x.id) cancelEdit();
    setMsg({ ok: 'Expense deleted.', err: '' });
  }

  const typed = Math.round(Number(String(form.amount).replace(/,/g, '')) || 0);

  return (
    <>
      <div className="adm-vsum">
        <div><span className="ic"><Calendar /></span><p><b className="num">{formatLKR(stats.today)}</b><small>Spent today</small></p></div>
        <div><span className="ic"><Receipt /></span><p><b className="num">{formatLKR(stats.month)}</b><small>Spent this month</small></p></div>
        <div><span className="ic"><Wallet /></span><p><b className="num">{formatLKR(stats.year)}</b><small>Spent this year</small></p></div>
        <div className="exp-topcat"><span className="ic"><Tag /></span><p><b>{stats.top ? stats.top.label : '—'}</b><small>{stats.top ? `Biggest cost this month · ${formatLKR(stats.top.value)}` : 'Biggest cost this month'}</small></p></div>
      </div>

      <div className="exp-grid">
        <form id="exp-form" className={`adm-card adm-panel exp-form${editing ? ' is-edit' : ''}`} onSubmit={save} noValidate>
          <div className="exp-form-head">
            <span className="exp-form-ic">{editing ? <Pencil /> : <Plus />}</span>
            <div>
              <h2>{editing ? 'Edit expense' : 'Add an expense'}</h2>
              <p>{editing ? 'Change the details and save.' : 'Fill in what you paid and press Save.'}</p>
            </div>
            {editing && <button type="button" className="adm-icon-btn" onClick={cancelEdit} aria-label="Stop editing"><X /></button>}
          </div>

          <div className="exp-two">
            <label className="exp-field"><span>Date</span>
              <input className="input" type="date" max={today} value={form.date} onChange={set('date')} required />
            </label>
            <label className="exp-field"><span>Amount (Rs.)</span>
              <input className="input exp-amount num" inputMode="numeric" placeholder="0" value={form.amount} onChange={(e) => set('amount')(e.target.value.replace(/[^0-9]/g, ''))} required />
            </label>
          </div>

          <div className="exp-field"><span>What was it for?</span>
            <div className="exp-cats" role="radiogroup" aria-label="Category">
              {EXPENSE_CATEGORIES.map(([k, label]) => (
                <button type="button" role="radio" aria-checked={form.category === k} key={k} className={form.category === k ? 'on' : ''} onClick={() => set('category')(k)}>{label}</button>
              ))}
            </div>
          </div>

          <label className="exp-field"><span>Vehicle <em>(optional)</em></span>
            <select className="input" value={form.car} onChange={set('car')}>
              <option value="">Not for one vehicle</option>
              {cars.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </label>

          <div className="exp-field"><span>Paid by</span>
            <div className="exp-seg">
              {PAY_METHODS.map((m) => <button type="button" key={m} className={form.method === m ? 'on' : ''} onClick={() => set('method')(m)}>{m}</button>)}
            </div>
          </div>

          <label className="exp-field"><span>Note <em>(optional)</em></span>
            <input className="input" maxLength={200} placeholder="e.g. Full tank — Toyota Aqua, bill no. 2231" value={form.note} onChange={set('note')} />
          </label>

          {msg.err && <p className="err">{msg.err}</p>}
          {msg.ok && <p className="exp-ok">{msg.ok}</p>}

          <button className="btn btn-primary exp-save" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save changes' : `Save expense${typed ? ` · ${formatLKR(typed)}` : ''}`}
          </button>
          {editing && <button type="button" className="btn btn-ghost exp-save" onClick={cancelEdit}>Cancel</button>}
        </form>

        <section className="adm-card adm-panel exp-list">
          <div className="exp-list-head">
            <div className="exp-month">
              {month !== 'all' && <button type="button" className="adm-icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>}
              <b>{month === 'all' ? 'All expenses' : monthName(month)}</b>
              {month !== 'all' && <button type="button" className="adm-icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= thisMonth} aria-label="Next month">›</button>}
              <button type="button" className="exp-all" onClick={() => setMonth(month === 'all' ? thisMonth : 'all')}>{month === 'all' ? 'This month' : 'Show all'}</button>
            </div>
            <Link href="/admin/reports" className="exp-report-link"><BarChart /> Income report</Link>
          </div>
          <div className="adm-toolbar exp-tools">
            <label className="adm-search"><Search /><input placeholder="Search notes, vehicle, amount…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <select className="adm-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
              <option value="all">All categories</option>
              {EXPENSE_CATEGORIES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </div>

          {list.length === 0 ? (
            <div className="adm-empty big">
              <span className="adm-empty-ic"><Receipt /></span>
              <b>{rows.length === 0 ? 'No expenses yet' : 'No expenses here'}</b>
              <span>{rows.length === 0 ? 'Add your first expense with the form. It will show here and in the Income report.' : 'Try another month, category or search.'}</span>
            </div>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table adm-cards exp-table">
                <thead><tr><th>Date</th><th>Category</th><th>Details</th><th>Paid by</th><th className="r">Amount</th><th className="r" aria-label="Actions"></th></tr></thead>
                <tbody>
                  {list.map((x) => (
                    <tr key={x.id} className={editing === x.id ? 'is-open' : ''}>
                      <td className="cm"><b>{niceDay(x.date)}</b><small className="adm-sub">{x.date.slice(0, 4)}</small></td>
                      <td data-label="Category"><span className={`exp-cat c-${x.category}`}>{CATEGORY_LABEL[x.category] || x.category}</span></td>
                      <td data-label="Details" className="exp-det">
                        {x.note ? <span>{x.note}</span> : <span className="adm-muted">—</span>}
                        {x.carName && <small className="adm-sub"><Car /> {x.carName}</small>}
                      </td>
                      <td data-label="Paid by" className="adm-muted exp-by">{x.method || 'Cash'}</td>
                      <td data-label="Amount" className="r num exp-amt">{formatLKR(x.amount)}</td>
                      <td className="r ca">
                        <div className="adm-actions">
                          <button type="button" className="adm-act-icon edit" onClick={() => edit(x)} title="Edit" aria-label="Edit expense"><Pencil /></button>
                          <button type="button" className="adm-act-icon" onClick={() => del(x)} title="Delete" aria-label="Delete expense"><Trash /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.length > 0 && (
            <div className="exp-total">
              <span>{list.length} expense{list.length === 1 ? '' : 's'}{cat !== 'all' ? ` · ${CATEGORY_LABEL[cat]}` : ''}</span>
              <b className="num">Total {formatLKR(sum(list))}</b>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
