'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { formatLKR } from '@/lib/pricing';
import { Wallet, Receipt, Activity, Download, Car, Plus } from '../Icons';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (key) => `${MONTHS_LONG[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
const shiftMonth = (key, n) => new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1 + n, 1)).toISOString().slice(0, 7);
const daysIn = (key) => new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 0)).getUTCDate();
const dayLabel = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const short = (n) => (Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : Math.abs(n) >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(n)));
const pct = (now, before) => (!before ? null : Math.round(((now - before) / Math.abs(before)) * 100));
const money = (n) => (n < 0 ? '− ' + formatLKR(-n) : formatLKR(n));

// The buckets (days of a month, or months of a year) with income, expenses and net in each.
function build(income, expenses, mode, period) {
  const keys = mode === 'daily'
    ? Array.from({ length: daysIn(period) }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`)
    : Array.from({ length: 12 }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`);
  const at = Object.fromEntries(keys.map((k) => [k, { key: k, income: 0, expenses: 0, bookings: 0, items: 0 }]));
  const cut = (day) => (mode === 'daily' ? day : day.slice(0, 7));
  for (const x of income) { const b = at[cut(x.day)]; if (b) { b.income += x.amount; b.bookings += 1; } }
  for (const x of expenses) { const b = at[cut(x.day)]; if (b) { b.expenses += x.amount; b.items += 1; } }
  const rows = keys.map((k) => ({ ...at[k], net: at[k].income - at[k].expenses }));
  const tot = rows.reduce((t, r) => ({ income: t.income + r.income, expenses: t.expenses + r.expenses, bookings: t.bookings + r.bookings, items: t.items + r.items }), { income: 0, expenses: 0, bookings: 0, items: 0 });
  return { rows, tot: { ...tot, net: tot.income - tot.expenses } };
}

export default function ReportsAdmin({ income, expenses, today }) {
  const [mode, setMode] = useState('daily');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const [hideEmpty, setHideEmpty] = useState(true);
  const period = mode === 'daily' ? month : year;
  const prevPeriod = mode === 'daily' ? shiftMonth(month, -1) : String(Number(year) - 1);
  const atEnd = mode === 'daily' ? month >= today.slice(0, 7) : year >= today.slice(0, 4);

  const cur = useMemo(() => build(income, expenses, mode, period), [income, expenses, mode, period]);
  const prev = useMemo(() => build(income, expenses, mode, prevPeriod).tot, [income, expenses, mode, prevPeriod]);
  const inPeriod = (day) => day.startsWith(period);

  const byCat = useMemo(() => {
    const m = {}; // same type typed in different cases counts as one
    for (const x of expenses) {
      if (!inPeriod(x.day)) continue;
      const k = x.type.toLowerCase();
      (m[k] ||= { label: x.type, value: 0 }).value += x.amount;
    }
    return Object.values(m).sort((a, b) => b.value - a.value);
  }, [expenses, period]); // eslint-disable-line react-hooks/exhaustive-deps
  const byCar = useMemo(() => {
    const m = {};
    for (const x of income) if (inPeriod(x.day) && x.amount > 0) m[x.car] = (m[x.car] || 0) + x.amount;
    return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [income, period]); // eslint-disable-line react-hooks/exhaustive-deps

  const { tot } = cur;
  const margin = tot.income > 0 ? Math.round((tot.net / tot.income) * 100) : null;
  const vs = mode === 'daily' ? 'vs last month' : 'vs last year';
  const label = mode === 'daily' ? monthName(month) : year;
  const rowName = (k) => (mode === 'daily' ? dayLabel(k) : monthName(k));
  const future = (k) => (mode === 'daily' ? k > today : k > today.slice(0, 7));
  const tableRows = cur.rows.filter((r) => !future(r.key) && (!hideEmpty || r.income || r.expenses));

  function exportCsv() {
    const head = [mode === 'daily' ? 'Date' : 'Month', 'Bookings', 'Income (LKR)', 'Expenses (LKR)', 'Actual income (LKR)'];
    const body = cur.rows.filter((r) => !future(r.key)).map((r) => [r.key, r.bookings, r.income, r.expenses, r.net]);
    const csv = [head, ...body, ['Total', tot.bookings, tot.income, tot.expenses, tot.net]].map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `Shan-Rent-a-Car-income-${period}.csv` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  return (
    <>
      <div className="rep-bar adm-card">
        <div className="adm-seg rep-mode" role="group" aria-label="Report type">
          <button className={mode === 'daily' ? 'on' : ''} onClick={() => setMode('daily')}>Daily</button>
          <button className={mode === 'monthly' ? 'on' : ''} onClick={() => setMode('monthly')}>Monthly</button>
        </div>
        <div className="rep-period">
          <button type="button" className="adm-icon-btn" aria-label="Previous" onClick={() => (mode === 'daily' ? setMonth(shiftMonth(month, -1)) : setYear(String(Number(year) - 1)))}>‹</button>
          <b>{label}</b>
          <button type="button" className="adm-icon-btn" aria-label="Next" disabled={atEnd} onClick={() => (mode === 'daily' ? setMonth(shiftMonth(month, 1)) : setYear(String(Number(year) + 1)))}>›</button>
          {!atEnd && <button type="button" className="rep-now" onClick={() => (mode === 'daily' ? setMonth(today.slice(0, 7)) : setYear(today.slice(0, 4)))}>{mode === 'daily' ? 'This month' : 'This year'}</button>}
        </div>
        <div className="rep-bar-right">
          <Link href="/admin/expenses" className="btn btn-ghost btn-sm"><Plus /> Add expense</Link>
          <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv}><Download /> Export</button>
        </div>
      </div>

      <div className="rep-kpis">
        <Kpi tone="in" icon={Wallet} label="Income" value={formatLKR(tot.income)} sub={`${tot.bookings} booking${tot.bookings === 1 ? '' : 's'}`} change={pct(tot.income, prev.income)} vs={vs} />
        <Kpi tone="out" icon={Receipt} label="Expenses" value={formatLKR(tot.expenses)} sub={`${tot.items} expense${tot.items === 1 ? '' : 's'}`} change={pct(tot.expenses, prev.expenses)} vs={vs} upIsBad />
        <Kpi tone={tot.net < 0 ? 'loss' : 'net'} icon={Activity} label="Actual income" value={money(tot.net)} sub={tot.net < 0 ? 'Loss — expenses are more than income' : 'Income − expenses'} change={pct(tot.net, prev.net)} vs={vs} big />
        <div className="adm-card rep-kpi rep-margin">
          <small>Profit margin</small>
          <b className="num">{margin == null ? '—' : `${margin}%`}</b>
          <span className="rep-gauge" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, margin || 0))}%` }} /></span>
          <em>{margin == null ? 'No income in this period' : `You keep Rs. ${Math.max(0, margin)} of every Rs. 100 earned`}</em>
        </div>
      </div>

      <section className="adm-card adm-panel rep-chart-card">
        <div className="adm-panel-head">
          <h2>{mode === 'daily' ? `Day by day · ${label}` : `Month by month · ${label}`}</h2>
          <div className="rep-legend"><span><i className="in" /> Income</span><span><i className="out" /> Expenses</span></div>
        </div>
        <Bars rows={cur.rows} mode={mode} future={future} rowName={rowName} />
      </section>

      <div className="rep-two">
        <section className="adm-card adm-panel">
          <div className="adm-panel-head"><h2><Receipt /> Where the money went</h2></div>
          <HBars items={byCat} tone="out" empty={<>No expenses in {label}. <Link href="/admin/expenses" className="adm-link">Add an expense</Link></>} />
        </section>
        <section className="adm-card adm-panel">
          <div className="adm-panel-head"><h2><Car /> Income by vehicle</h2></div>
          <HBars items={byCar} tone="in" empty={`No income from bookings in ${label}.`} />
        </section>
      </div>

      <section className="adm-card adm-panel">
        <div className="adm-panel-head">
          <h2>{mode === 'daily' ? 'Daily breakdown' : 'Monthly breakdown'}</h2>
          <label className="rep-check"><input type="checkbox" checked={hideEmpty} onChange={(e) => setHideEmpty(e.target.checked)} /> Hide {mode === 'daily' ? 'days' : 'months'} with nothing</label>
        </div>
        {tableRows.length === 0 ? (
          <div className="adm-empty">Nothing recorded in {label} yet.</div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table rep-table">
              <thead><tr><th>{mode === 'daily' ? 'Day' : 'Month'}</th><th className="r rep-bk">Bookings</th><th className="r">Income</th><th className="r">Expenses</th><th className="r">Actual income</th></tr></thead>
              <tbody>
                {tableRows.map((r) => (
                  <tr key={r.key}>
                    <td className="cm"><b>{rowName(r.key)}</b></td>
                    <td data-label="Bookings" className="r num rep-bk">{r.bookings || '—'}</td>
                    <td data-label="Income" className="r num">{r.income ? formatLKR(r.income) : '—'}</td>
                    <td data-label="Expenses" className="r num">{r.expenses ? formatLKR(r.expenses) : '—'}</td>
                    <td data-label="Actual income" className={`r num rep-net ${r.net < 0 ? 'neg' : r.net > 0 ? 'pos' : ''}`}>{money(r.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td className="cm"><b>Total · {label}</b></td><td data-label="Bookings" className="r num rep-bk">{tot.bookings}</td><td data-label="Income" className="r num">{formatLKR(tot.income)}</td><td data-label="Expenses" className="r num">{formatLKR(tot.expenses)}</td><td data-label="Actual income" className={`r num rep-net ${tot.net < 0 ? 'neg' : 'pos'}`}>{money(tot.net)}</td></tr>
              </tfoot>
            </table>
          </div>
        )}
        <p className="adm-foot-note">Income = money received from bookings (the advance, or the full amount with extra charges once the car is returned), counted on the pick-up date. Cancelled bookings are not counted.</p>
      </section>
    </>
  );
}

function Kpi({ tone, icon: Icon, label, value, sub, change, vs, upIsBad = false, big = false }) {
  const good = change == null || change === 0 ? null : upIsBad ? change < 0 : change > 0;
  return (
    <div className={`adm-card rep-kpi k-${tone}${big ? ' big' : ''}`}>
      <span className="rep-kpi-ic"><Icon /></span>
      <small>{label}</small>
      <b className="num">{value}</b>
      <span className="rep-kpi-foot">
        <em>{sub}</em>
        {change != null && <span className={`rep-delta ${good == null ? 'flat' : good ? 'good' : 'bad'}`}>{change > 0 ? '↑' : change < 0 ? '↓' : '→'} {Math.abs(change)}% <small>{vs}</small></span>}
      </span>
    </div>
  );
}

// Income and expense bars side by side for each day / month, with a hover card.
function Bars({ rows, mode, future, rowName }) {
  const [hover, setHover] = useState(null);
  const W = 1100, H = 300, L = 52, R = 8, T = 14, B = 30;
  const iw = W - L - R, ih = H - T - B;
  const max = Math.max(0, ...rows.map((r) => Math.max(r.income, r.expenses)));
  const p = max ? 10 ** Math.floor(Math.log10(max)) : 1;
  const top = max ? [1, 2, 2.5, 5, 10].map((n) => n * p).find((v) => v >= max) : 4;
  const step = iw / rows.length;
  const bw = Math.max(4, Math.min(26, (step - 8) / 2));
  const every = step < 24 ? 2 : 1;
  const y = (v) => T + ih - (v / top) * ih;
  const bar = (x, v) => {
    const h = (v / top) * ih;
    if (h <= 0) return null;
    const r = Math.min(3, bw / 2, h);
    const yy = T + ih - h;
    return `M${x},${T + ih} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${T + ih} Z`;
  };
  const h = hover != null ? rows[hover] : null;
  return (
    <div className="rep-chart" onMouseLeave={() => setHover(null)}>
      <div className="rep-chart-in">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Income and expenses chart">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(top * t)} y2={y(top * t)} stroke="#eceef2" strokeDasharray={t ? '3 5' : undefined} />
            <text x={L - 8} y={y(top * t) + 4} textAnchor="end" fontSize="11" fill="#6b7280">{max ? short(top * t) : t * 4 === 0 ? '0' : ''}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const x0 = L + step * i + (step - (bw * 2 + 2)) / 2;
          const fut = future(r.key);
          const lab = mode === 'daily' ? String(Number(r.key.slice(8))) : MONTHS[Number(r.key.slice(5)) - 1];
          return (
            <g key={r.key} opacity={hover != null && hover !== i ? 0.45 : 1}>
              {hover === i && <rect x={L + step * i} y={T} width={step} height={ih} fill="rgba(15,23,42,.04)" rx="4" />}
              <path d={bar(x0, r.income) || ''} fill="#2563eb" />
              <path d={bar(x0 + bw + 2, r.expenses) || ''} fill="#ea7a1a" />
              {(i % every === 0 || i === rows.length - 1) && <text x={L + step * i + step / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={fut ? '#c4c8d0' : '#6b7280'}>{lab}</text>}
              <rect x={L + step * i} y={T} width={step} height={ih + B} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
            </g>
          );
        })}
      </svg>
      {max === 0 && <div className="adm-chart-empty">No income or expenses in this period yet.</div>}
      {h && (h.income > 0 || h.expenses > 0) && (
        <div className="rep-tip" style={{ left: `${((L + step * hover + step / 2) / W) * 100}%` }}>
          <b>{rowName(h.key)}</b>
          <span><i className="in" /> Income <em>{formatLKR(h.income)}</em></span>
          <span><i className="out" /> Expenses <em>{formatLKR(h.expenses)}</em></span>
          <span className="net">Actual income <em>{money(h.net)}</em></span>
        </div>
      )}
      </div>
    </div>
  );
}

function HBars({ items, tone, empty }) {
  if (!items.length) return <div className="adm-empty">{empty}</div>;
  const total = items.reduce((s, x) => s + x.value, 0);
  const max = items[0].value;
  return (
    <ul className={`rep-hbars ${tone}`}>
      {items.map((x) => (
        <li key={x.label}>
          <span className="rep-hb-top"><span>{x.label}</span><b className="num">{formatLKR(x.value)} <small>{Math.round((x.value / total) * 100)}%</small></b></span>
          <span className="rep-hb-track"><i style={{ width: `${Math.max(2, (x.value / max) * 100)}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}
