'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { formatLKR } from '@/lib/pricing';
import { TYPE_SUGGESTIONS, expenseType } from '@/lib/finance';
import { Search, Pencil, Trash, Receipt, Calendar, Wallet, Tag, Plus, BarChart, X } from '../Icons';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (key) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
const shiftMonth = (key, n) => new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);
const niceDay = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const sum = (rows) => rows.reduce((s, x) => s + (Number(x.amount) || 0), 0);

export default function ExpensesAdmin({ initial, today }) {
  const [rows, setRows] = useState(initial);
  const [form, setForm] = useState(null); // the pop-up: null = closed, { id? } = add / edit
  const [ok, setOk] = useState('');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [type, setType] = useState('all');
  const [q, setQ] = useState('');
  const thisMonth = today.slice(0, 7);

  // types used before come first in the suggestions
  const types = useMemo(() => {
    const seen = new Map();
    for (const x of rows) { const t = expenseType(x); if (!seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t); }
    for (const t of TYPE_SUGGESTIONS) if (!seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
    return [...seen.values()];
  }, [rows]);
  const usedTypes = useMemo(() => [...new Map(rows.map((x) => [expenseType(x).toLowerCase(), expenseType(x)])).values()].sort(), [rows]);

  const stats = useMemo(() => {
    const m = rows.filter((x) => x.date.startsWith(thisMonth));
    const by = {};
    for (const x of m) { const k = expenseType(x).toLowerCase(); (by[k] ||= { label: expenseType(x), value: 0 }).value += x.amount; }
    const top = Object.values(by).sort((a, b) => b.value - a.value)[0] || null;
    return { today: sum(rows.filter((x) => x.date === today)), month: sum(m), year: sum(rows.filter((x) => x.date.startsWith(today.slice(0, 4)))), top };
  }, [rows, today, thisMonth]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((x) => month === 'all' || x.date.startsWith(month))
      .filter((x) => type === 'all' || expenseType(x).toLowerCase() === type)
      .filter((x) => !s || [expenseType(x), x.note, String(x.amount)].join(' ').toLowerCase().includes(s))
      .sort((a, b) => (a.date === b.date ? String(b.createdAt).localeCompare(String(a.createdAt)) : a.date < b.date ? 1 : -1));
  }, [rows, month, type, q]);

  function saved(x, editing) {
    setRows((all) => (editing ? all.map((r) => (r.id === x.id ? x : r)) : [x, ...all]));
    setOk(`${editing ? 'Updated' : 'Added'}: ${expenseType(x)} · ${formatLKR(x.amount)} · ${niceDay(x.date)}`);
    if (month !== 'all' && !x.date.startsWith(month)) setMonth(x.date.slice(0, 7));
    setForm(null);
  }

  async function del(x) {
    if (!confirm(`Delete this expense?\n\n${expenseType(x)} · ${formatLKR(x.amount)} · ${niceDay(x.date)}`)) return;
    const res = await fetch('/api/admin/expenses', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: x.id }) }).catch(() => null);
    if (!res || !res.ok) return alert('Could not delete. Please try again.');
    setRows((all) => all.filter((r) => r.id !== x.id));
    setOk('Expense deleted.');
  }

  return (
    <>
      <div className="adm-vsum">
        <div><span className="ic"><Calendar /></span><p><b className="num">{formatLKR(stats.today)}</b><small>Spent today</small></p></div>
        <div><span className="ic"><Receipt /></span><p><b className="num">{formatLKR(stats.month)}</b><small>Spent this month</small></p></div>
        <div><span className="ic"><Wallet /></span><p><b className="num">{formatLKR(stats.year)}</b><small>Spent this year</small></p></div>
        <div className="exp-topcat"><span className="ic"><Tag /></span><p><b>{stats.top ? stats.top.label : '—'}</b><small>{stats.top ? `Biggest cost this month · ${formatLKR(stats.top.value)}` : 'Biggest cost this month'}</small></p></div>
      </div>

      {ok && <p className="admin-ok">{ok}</p>}

      <section className="adm-card adm-panel exp-list">
        <div className="exp-list-head">
          <div className="exp-month">
            {month !== 'all' && <button type="button" className="adm-icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>}
            <b>{month === 'all' ? 'All expenses' : monthName(month)}</b>
            {month !== 'all' && <button type="button" className="adm-icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= thisMonth} aria-label="Next month">›</button>}
            <button type="button" className="exp-all" onClick={() => setMonth(month === 'all' ? thisMonth : 'all')}>{month === 'all' ? 'This month' : 'Show all'}</button>
          </div>
          <div className="exp-head-r">
            <Link href="/admin/reports" className="exp-report-link"><BarChart /> Income report</Link>
            <button type="button" className="btn btn-primary exp-add" onClick={() => { setOk(''); setForm({}); }}><Plus /> Add expense</button>
          </div>
        </div>

        <div className="adm-toolbar exp-tools">
          <label className="adm-search"><Search /><input placeholder="Search type, description or amount…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {usedTypes.length > 1 && (
            <select className="adm-select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Expense type">
              <option value="all">All types</option>
              {usedTypes.map((t) => <option key={t} value={t.toLowerCase()}>{t}</option>)}
            </select>
          )}
        </div>

        {list.length === 0 ? (
          <div className="adm-empty big">
            <span className="adm-empty-ic"><Receipt /></span>
            <b>{rows.length === 0 ? 'No expenses yet' : 'No expenses here'}</b>
            <span>{rows.length === 0 ? 'Press “Add expense” to add the first one. It will show here and in the Income report.' : 'Try another month or search.'}</span>
            {rows.length === 0 && <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({})}><Plus /> Add expense</button>}
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table adm-cards exp-table">
              <thead><tr><th>Date</th><th>Expense type</th><th>Description</th><th className="r">Amount</th><th className="r" aria-label="Actions"></th></tr></thead>
              <tbody>
                {list.map((x) => (
                  <tr key={x.id}>
                    <td className="cm"><b>{niceDay(x.date)}</b><small className="adm-sub">{x.date.slice(0, 4)}</small></td>
                    <td data-label="Type"><span className="exp-cat">{expenseType(x)}</span></td>
                    <td data-label="Description" className="exp-det">{x.note ? <span>{x.note}</span> : <span className="adm-muted">—</span>}</td>
                    <td data-label="Amount" className="r num exp-amt">{formatLKR(x.amount)}</td>
                    <td className="r ca">
                      <div className="adm-actions">
                        <button type="button" className="adm-act-icon edit" onClick={() => { setOk(''); setForm(x); }} title="Edit" aria-label="Edit expense"><Pencil /></button>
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
            <span>{list.length} expense{list.length === 1 ? '' : 's'}{type !== 'all' ? ` · ${usedTypes.find((t) => t.toLowerCase() === type) || ''}` : ''}</span>
            <b className="num">Total {formatLKR(sum(list))}</b>
          </div>
        )}
      </section>

      {form && <ExpenseForm x={form} today={today} types={types} onClose={() => setForm(null)} onSaved={saved} />}
    </>
  );
}

// The pop-up form: expense type, amount, date and description.
function ExpenseForm({ x, today, types, onClose, onSaved }) {
  const editing = !!x.id;
  const [f, setF] = useState({ type: x.id ? expenseType(x) : '', amount: x.amount ? String(x.amount) : '', date: x.date || today, note: x.note || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const first = useRef(null);
  useEffect(() => { first.current?.focus(); }, []);
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  const set = (k) => (e) => { setF((v) => ({ ...v, [k]: e.target.value })); setErr(''); };
  const amount = Math.round(Number(f.amount) || 0);

  async function save(e) {
    e.preventDefault();
    if (!f.type.trim()) return setErr('Please type what the expense was for (e.g. Fuel).');
    if (!amount) return setErr('Please enter the amount.');
    setBusy(true);
    const res = await fetch('/api/admin/expenses', { method: editing ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, id: x.id }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setErr(data.error || 'Could not save. Please try again.');
    onSaved(data.expense, editing);
  }

  return (
    <div className="adm-modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="adm-modal exp-modal" role="dialog" aria-modal="true" aria-label={editing ? 'Edit expense' : 'Add expense'} onSubmit={save} noValidate>
        <button type="button" className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="exp-form-head">
          <span className="exp-form-ic">{editing ? <Pencil /> : <Receipt />}</span>
          <div>
            <h2>{editing ? 'Edit expense' : 'Add expense'}</h2>
            <p>{editing ? 'Change the details and save.' : 'Type what you paid for and how much.'}</p>
          </div>
        </div>

        <label className="exp-field"><span>Expense type</span>
          <input ref={first} className="input" list="exp-types" maxLength={60} placeholder="e.g. Fuel, Car service, Driver salary" value={f.type} onChange={set('type')} autoComplete="off" />
          <datalist id="exp-types">{types.map((t) => <option key={t} value={t} />)}</datalist>
        </label>

        <div className="exp-two">
          <label className="exp-field"><span>Amount (Rs.)</span>
            <input className="input exp-amount num" inputMode="numeric" placeholder="0" value={f.amount} onChange={(e) => { setF((v) => ({ ...v, amount: e.target.value.replace(/[^0-9]/g, '') })); setErr(''); }} />
          </label>
          <label className="exp-field"><span>Date</span>
            <input className="input" type="date" max={today} value={f.date} onChange={set('date')} />
          </label>
        </div>

        <label className="exp-field"><span>Description <em>(optional)</em></span>
          <textarea className="input exp-note" rows={3} maxLength={300} placeholder="e.g. Full tank for Toyota Aqua, bill no. 2231" value={f.note} onChange={set('note')} />
        </label>

        {err && <p className="err">{err}</p>}

        <div className="adm-modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : `Save expense${amount ? ` · ${formatLKR(amount)}` : ''}`}</button>
        </div>
      </form>
    </div>
  );
}
