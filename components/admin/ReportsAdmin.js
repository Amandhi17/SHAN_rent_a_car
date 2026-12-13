'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import ExportMenu from './ExportMenu';
import { exportPdf } from './pdfExport';
import { formatLKR } from '@/lib/pricing';
import { Wallet, Receipt, Activity, Car, Zap, Calendar, Tag, Clock } from '../Icons';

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
  for (const x of income) { const b = at[cut(x.day)]; if (b) { b.income += x.amount; b.bookings += x.amount > 0 ? 1 : 0; } }
  for (const x of expenses) { const b = at[cut(x.day)]; if (b) { b.expenses += x.amount; b.items += 1; } }
  const rows = keys.map((k) => ({ ...at[k], net: at[k].income - at[k].expenses }));
  const tot = rows.reduce((t, r) => ({ income: t.income + r.income, expenses: t.expenses + r.expenses, bookings: t.bookings + r.bookings, items: t.items + r.items }), { income: 0, expenses: 0, bookings: 0, items: 0 });
  return { rows, tot: { ...tot, net: tot.income - tot.expenses } };
}

export default function ReportsAdmin({ income, expenses, today, toCollect = 0, toCollectCount = 0 }) {
  const [mode, setMode] = useState('daily');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const [hideEmpty, setHideEmpty] = useState(true);
  const [chart, setChart] = useState('total');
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
    for (const x of income) if (inPeriod(x.day)) m[x.car] = (m[x.car] || 0) + x.amount;
    for (const k of Object.keys(m)) if (m[k] <= 0) delete m[k];
    return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [income, period]); // eslint-disable-line react-hooks/exhaustive-deps

  const { tot } = cur;
  const margin = tot.income > 0 ? Math.round((tot.net / tot.income) * 100) : null;
  const vs = mode === 'daily' ? 'vs last month' : 'vs last year';
  const label = mode === 'daily' ? monthName(month) : year;
  const rowName = (k) => (mode === 'daily' ? dayLabel(k) : monthName(k));
  const future = (k) => (mode === 'daily' ? k > today : k > today.slice(0, 7));
  const pastRows = cur.rows.filter((r) => !future(r.key));
  const passed = Math.max(1, pastRows.length);
  const avg = Math.round(tot.income / passed);
  const best = pastRows.reduce((m, r) => (r.income > (m?.income || 0) ? r : m), null);
  const tableRows = cur.rows.filter((r) => !future(r.key) && (!hideEmpty || r.income || r.expenses));

  // branded PDF of what is on screen: the totals, the breakdown, expenses and vehicles
  function exportPdfReport() {
    const lkr = (n) => (n < 0 ? '- ' : '') + formatLKR(Math.abs(n));
    const rows = cur.rows.filter((r) => !future(r.key) && (r.income || r.expenses));
    return exportPdf({
      title: 'Income Report',
      filename: `Shan-Rent-a-Car-income-${period}.pdf`,
      orientation: 'portrait',
      subtitle: `${mode === 'daily' ? 'Daily report' : 'Monthly report'}  |  ${label}`,
      summary: [
        { label: 'Income', value: formatLKR(tot.income) },
        { label: 'Expenses', value: formatLKR(tot.expenses) },
        { label: 'Actual income', value: lkr(tot.net) },
        { label: 'Profit margin', value: margin == null ? '-' : `${margin}%` },
      ],
      columns: [
        { header: mode === 'daily' ? 'Day' : 'Month', bold: true },
        { header: 'Payments', align: 'center' },
        { header: 'Income', align: 'right', nowrap: true },
        { header: 'Expenses', align: 'right', nowrap: true },
        { header: 'Actual income', align: 'right', nowrap: true },
      ],
      rows: rows.map((r) => [rowName(r.key), r.bookings || '-', r.income ? formatLKR(r.income) : '-', r.expenses ? formatLKR(r.expenses) : '-', lkr(r.net)]),
      totals: [`Total  |  ${label}`, String(tot.bookings), formatLKR(tot.income), formatLKR(tot.expenses), lkr(tot.net)],
      signCol: 4,
      sections: [
        byCat.length && { title: 'Where the money went', columns: [{ header: 'Expense type', bold: true }, { header: 'Amount', align: 'right', nowrap: true }, { header: 'Share', align: 'right', nowrap: true }], rows: byCat.map((x) => [x.label, formatLKR(x.value), `${Math.round((x.value / (tot.expenses || 1)) * 100)}%`]), totals: ['Total expenses', formatLKR(tot.expenses), '100%'] },
        byCar.length && { title: 'Income by vehicle', columns: [{ header: 'Vehicle', bold: true }, { header: 'Income', align: 'right', nowrap: true }, { header: 'Share', align: 'right', nowrap: true }], rows: byCar.map((x) => [x.label, formatLKR(x.value), `${Math.round((x.value / (tot.income || 1)) * 100)}%`]) },
      ].filter(Boolean),
      note: `Income = money received from customers (advance and full payments, less refunds) on the day it was paid. Still to collect: ${formatLKR(toCollect)}`,
    });
  }

  function exportCsv() {
    const head = [mode === 'daily' ? 'Date' : 'Month', 'Payments', 'Income (LKR)', 'Expenses (LKR)', 'Actual income (LKR)'];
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
          <ExportMenu onPdf={exportPdfReport} onCsv={exportCsv} />
        </div>
      </div>

      <div className="rep-hero-row">
        <div className={`rep-hero${tot.net < 0 ? ' loss' : ''}`}>
          <div className="rep-hero-top">
            <span className="rep-hero-ic"><Activity /></span>
            <span>Actual income · {label}</span>
            {pct(tot.net, prev.net) != null && <Delta change={pct(tot.net, prev.net)} vs={vs} dark />}
          </div>
          <b className="rep-hero-num num">{money(tot.net)}</b>
          <p className="rep-hero-sub">{tot.net < 0 ? 'Expenses were more than income in this period.' : margin == null ? 'No income in this period yet.' : `You keep Rs. ${margin} of every Rs. 100 you earn.`}</p>
          <div className="rep-split" aria-hidden="true">
            <i className="in" style={{ flexGrow: tot.income || (tot.expenses ? 0 : 1) }} />
            <i className="out" style={{ flexGrow: tot.expenses }} />
          </div>
          <div className="rep-split-legend">
            <span><i className="in" /> Income <b className="num">{formatLKR(tot.income)}</b></span>
            <span><i className="out" /> Expenses <b className="num">{formatLKR(tot.expenses)}</b></span>
          </div>
        </div>
        <Kpi tone="in" icon={Wallet} label="Income" value={formatLKR(tot.income)} sub={`${tot.bookings} payment${tot.bookings === 1 ? '' : 's'}`} change={pct(tot.income, prev.income)} vs={vs} spark={cur.rows.filter((r) => !future(r.key)).map((r) => r.income)} />
        <Kpi tone="out" icon={Receipt} label="Expenses" value={formatLKR(tot.expenses)} sub={`${tot.items} expense${tot.items === 1 ? '' : 's'}`} change={pct(tot.expenses, prev.expenses)} vs={vs} upIsBad spark={cur.rows.filter((r) => !future(r.key)).map((r) => r.expenses)} />
      </div>

      <div className="rep-highs">
        <High icon={Zap} label={mode === 'daily' ? 'Best day' : 'Best month'} value={best ? rowName(best.key) : '—'} note={best ? `${formatLKR(best.income)} income` : 'No income yet'} />
        <High icon={Calendar} label={mode === 'daily' ? 'Average per day' : 'Average per month'} value={formatLKR(avg)} note={`income over ${passed} ${mode === 'daily' ? (passed === 1 ? 'day' : 'days') : (passed === 1 ? 'month' : 'months')}`} />
        <High icon={Clock} label="Still to collect" value={formatLKR(toCollect)} note={toCollectCount ? `from ${toCollectCount} booking${toCollectCount === 1 ? '' : 's'} (all dates)` : 'Nothing due — all paid'} />
        <High icon={Tag} label="Biggest expense" value={byCat[0]?.label || '—'} note={byCat[0] ? formatLKR(byCat[0].value) : 'No expenses yet'} />
      </div>

      <section className="adm-card adm-panel rep-chart-card">
        <div className="adm-panel-head">
          <div>
            <h2>{chart === 'total' ? 'Running total' : mode === 'daily' ? 'Day by day' : 'Month by month'} · {label}</h2>
            <p className="rep-chart-sub">{chart === 'total' ? 'How income and expenses add up through the period.' : `Income and expenses for each ${mode === 'daily' ? 'day' : 'month'}.`}</p>
          </div>
          <div className="rep-chart-tools">
            <div className="rep-legend"><span><i className="in" /> Income</span><span><i className="out" /> Expenses</span></div>
            <div className="adm-seg rep-mode sm" role="group" aria-label="Chart">
              <button className={chart === 'total' ? 'on' : ''} onClick={() => setChart('total')}>Running total</button>
              <button className={chart === 'bars' ? 'on' : ''} onClick={() => setChart('bars')}>{mode === 'daily' ? 'Per day' : 'Per month'}</button>
            </div>
          </div>
        </div>
        {chart === 'total'
          ? <Area rows={cur.rows} mode={mode} future={future} rowName={rowName} />
          : <Bars rows={cur.rows} mode={mode} future={future} rowName={rowName} />}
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
              <thead><tr><th>{mode === 'daily' ? 'Day' : 'Month'}</th><th className="r rep-bk">Payments</th><th className="r">Income</th><th className="r">Expenses</th><th className="r">Actual income</th></tr></thead>
              <tbody>
                {tableRows.map((r) => (
                  <tr key={r.key}>
                    <td className="cm"><b>{rowName(r.key)}</b></td>
                    <td data-label="Payments" className="r num rep-bk">{r.bookings || '—'}</td>
                    <td data-label="Income" className="r num">{r.income ? formatLKR(r.income) : '—'}</td>
                    <td data-label="Expenses" className="r num">{r.expenses ? formatLKR(r.expenses) : '—'}</td>
                    <td data-label="Actual income" className={`r num rep-net ${r.net < 0 ? 'neg' : r.net > 0 ? 'pos' : ''}`}>{money(r.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td className="cm"><b>Total · {label}</b></td><td data-label="Payments" className="r num rep-bk">{tot.bookings}</td><td data-label="Income" className="r num">{formatLKR(tot.income)}</td><td data-label="Expenses" className="r num">{formatLKR(tot.expenses)}</td><td data-label="Actual income" className={`r num rep-net ${tot.net < 0 ? 'neg' : 'pos'}`}>{money(tot.net)}</td></tr>
              </tfoot>
            </table>
          </div>
        )}
        <p className="adm-foot-note">Income = money actually received from customers (advance and full payments, less refunds), counted on the day it was paid. Add payments with the Pay button on the Bookings page.</p>
      </section>
    </>
  );
}

function Delta({ change, vs, upIsBad = false, dark = false }) {
  const good = change === 0 ? null : upIsBad ? change < 0 : change > 0;
  return <span className={`rep-delta ${good == null ? 'flat' : good ? 'good' : 'bad'}${dark ? ' dark' : ''}`}>{change > 0 ? '↑' : change < 0 ? '↓' : '→'} {Math.abs(change)}% <small>{vs}</small></span>;
}

function Spark({ values, tone }) {
  const W = 220, H = 46;
  let run = 0;
  const pts = values.map((v) => (run += v));
  const max = Math.max(1, ...pts);
  const n = Math.max(1, pts.length - 1);
  const xy = pts.map((v, i) => [(i / n) * W, H - 3 - (v / max) * (H - 8)]);
  if (xy.length === 1) xy.push([W, xy[0][1]]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className={`rep-spark ${tone}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L${W},${H} L0,${H} Z`} className="a" />
      <path d={line} className="l" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Kpi({ tone, icon: Icon, label, value, sub, change, vs, upIsBad = false, spark = [] }) {
  return (
    <div className={`adm-card rep-kpi k-${tone}`}>
      <div className="rep-kpi-head"><span className="rep-kpi-ic"><Icon /></span><small>{label}</small></div>
      <b className="num">{value}</b>
      <span className="rep-kpi-foot">
        <em>{sub}</em>
        {change != null && <Delta change={change} vs={vs} upIsBad={upIsBad} />}
      </span>
      <Spark values={spark} tone={tone} />
    </div>
  );
}

function High({ icon: Icon, label, value, note }) {
  return (
    <div className="adm-card rep-high">
      <span className="rep-high-ic"><Icon /></span>
      <div><small>{label}</small><b title={value}>{value}</b><em>{note}</em></div>
    </div>
  );
}

// Running totals of income and expenses through the period, with a hover line.
function Area({ rows, mode, future, rowName }) {
  const [hover, setHover] = useState(null);
  const W = 1100, H = 250, L = 56, R = 14, T = 16, B = 30;
  const iw = W - L - R, ih = H - T - B;
  let a = 0, b = 0;
  const pts = rows.map((r) => ({ ...r, ci: (a += r.income), ce: (b += r.expenses), fut: future(r.key) }));
  const past = pts.filter((p) => !p.fut);
  const max = Math.max(0, ...past.map((p) => Math.max(p.ci, p.ce)));
  const pw = max ? 10 ** Math.floor(Math.log10(max)) : 1;
  const top = max ? [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].map((n) => n * pw).find((v) => v >= max) : 4;
  const n = rows.length;
  const x = (i) => L + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => T + ih - (v / top) * ih;
  const path = (k) => past.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join(' ');
  const area = (k) => (past.length ? `${path(k)} L${x(past.length - 1).toFixed(1)},${T + ih} L${x(0)},${T + ih} Z` : '');
  const every = n > 20 ? 5 : n > 12 ? 2 : 1;
  function move(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - L) / iw) * (n - 1));
    setHover(i >= 0 && i < past.length ? i : past.length ? Math.min(Math.max(i, 0), past.length - 1) : null);
  }
  const h = hover != null ? past[hover] : null;
  return (
    <div className="rep-chart" onMouseLeave={() => setHover(null)}>
      <div className="rep-chart-in">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Running total of income and expenses" onMouseMove={move} onClick={move}>
          <defs>
            <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2563eb" stopOpacity=".22" /><stop offset="1" stopColor="#2563eb" stopOpacity="0" /></linearGradient>
            <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ea7a1a" stopOpacity=".18" /><stop offset="1" stopColor="#ea7a1a" stopOpacity="0" /></linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(top * t)} y2={y(top * t)} stroke="#eceef2" strokeDasharray={t ? '3 5' : undefined} />
              <text x={L - 10} y={y(top * t) + 4} textAnchor="end" fontSize="11" fill="#6b7280">{max ? short(top * t) : t === 0 ? '0' : ''}</text>
            </g>
          ))}
          {rows.map((r, i) => (i % every === 0 || i === n - 1) && (
            <text key={r.key} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill={future(r.key) ? '#c4c8d0' : '#6b7280'}>{mode === 'daily' ? Number(r.key.slice(8)) : MONTHS[Number(r.key.slice(5)) - 1]}</text>
          ))}
          {max > 0 && (
            <>
              <path d={area('ce')} fill="url(#gOut)" />
              <path d={area('ci')} fill="url(#gIn)" />
              <path d={path('ce')} fill="none" stroke="#ea7a1a" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              <path d={path('ci')} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
              {past.length > 0 && (
                <>
                  <circle cx={x(past.length - 1)} cy={y(past[past.length - 1].ci)} r="5" fill="#2563eb" stroke="#fff" strokeWidth="2" />
                  <circle cx={x(past.length - 1)} cy={y(past[past.length - 1].ce)} r="5" fill="#ea7a1a" stroke="#fff" strokeWidth="2" />
                </>
              )}
            </>
          )}
          {h && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={T + ih} stroke="#94a3b8" strokeDasharray="3 4" />
              <circle cx={x(hover)} cy={y(h.ci)} r="5.5" fill="#2563eb" stroke="#fff" strokeWidth="2" />
              <circle cx={x(hover)} cy={y(h.ce)} r="5.5" fill="#ea7a1a" stroke="#fff" strokeWidth="2" />
            </g>
          )}
        </svg>
        {max === 0 && <div className="adm-chart-empty">No income or expenses in this period yet.</div>}
        {h && max > 0 && (
          <div className={`rep-tip${hover > past.length * 0.7 && hover > n * 0.55 ? ' left' : ''}`} style={{ left: `${(x(hover) / W) * 100}%` }}>
            <b>Up to {rowName(h.key)}</b>
            <span><i className="in" /> Income <em>{formatLKR(h.ci)}</em></span>
            <span><i className="out" /> Expenses <em>{formatLKR(h.ce)}</em></span>
            <span className="net">Actual income <em>{money(h.ci - h.ce)}</em></span>
          </div>
        )}
      </div>
    </div>
  );
}

// Income and expense bars side by side for each day / month, with a hover card.
function Bars({ rows, mode, future, rowName }) {
  const [hover, setHover] = useState(null);
  const W = 1100, H = 250, L = 52, R = 8, T = 14, B = 30;
  const iw = W - L - R, ih = H - T - B;
  const max = Math.max(0, ...rows.map((r) => Math.max(r.income, r.expenses)));
  const p = max ? 10 ** Math.floor(Math.log10(max)) : 1;
  const top = max ? [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].map((n) => n * p).find((v) => v >= max) : 4;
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
      {items.map((x, i) => (
        <li key={x.label}>
          <span className="rep-rank">{i + 1}</span>
          <div>
            <span className="rep-hb-top"><span title={x.label}>{x.label}</span><b className="num">{formatLKR(x.value)} <small>{Math.round((x.value / total) * 100)}%</small></b></span>
            <span className="rep-hb-track"><i style={{ width: `${Math.max(2, (x.value / max) * 100)}%` }} /></span>
          </div>
        </li>
      ))}
    </ul>
  );
}
