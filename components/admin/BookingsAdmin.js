'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { formatLKR, quote } from '@/lib/pricing';
import { niceDate } from '@/lib/format';
import { phoneDigits, waTo, normalizePhone } from '@/lib/phone';
import { confirmationMessage, returnMessage } from '@/lib/whatsapp';
import { InvoiceCell, InvoiceModal } from './Invoices';
import { isValidEmail, EMAIL_PATTERN, EMAIL_RULE } from '@/lib/email';
import { Badge, Empty } from './ui';
import ExportMenu from './ExportMenu';
import { exportPdf } from './pdfExport';
import { Search, Phone, Chevron, Plus, List, Calendar, Clock, CheckCircle, Car, Wallet, X, WhatsApp, Arrow, Check } from '../Icons';

const TABS = [['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];
const PERIODS = [['all', 'Any date'], ['today', 'Today'], ['week', 'Next 7 days'], ['upcoming', 'Upcoming'], ['month', 'This month'], ['past', 'Past']];

const addDays = (day, n) => {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
// same colour for a customer as on the Customers page
function tone(key) {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 50% 45%)`;
}
const asDay = (iso) => new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
const dayMonth = (iso) => (iso ? asDay(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '—');
const weekday = (iso) => (iso ? asDay(iso).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }) : '');
const isActive = (b) => b.status === 'pending' || b.status === 'confirmed';
const advanceOf = (b) => Math.max(0, Number(b.advance) || 0);
// money received: full total once the car is returned, otherwise the advance
const receivedOf = (b) => (b.status === 'completed' ? Number(b.total) || 0 : advanceOf(b));
const balanceOf = (b) => (b.status === 'completed' ? 0 : Math.max(0, (Number(b.total) || 0) - advanceOf(b)));

export default function BookingsAdmin({ initial, cars = [], today, startStatus = 'all', startQuery = '', prefill = null }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [tab, setTab] = useState(TABS.some(([k]) => k === startStatus) ? startStatus : 'all');
  const [q, setQ] = useState(startQuery);
  const [period, setPeriod] = useState('all');
  const [sort, setSort] = useState('newest');
  const [view, setView] = useState('list');
  const [open, setOpen] = useState(startQuery ? initial.find((b) => b.id === startQuery)?.id : null);
  const [invoice, setInvoice] = useState(null); // { id, type } of the invoice window
  const [adding, setAdding] = useState(!!prefill);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({ ok: '', err: '' });

  useEffect(() => { try { const v = localStorage.getItem('shan_admin_bookings_view'); if (v === 'list' || v === 'timeline') setView(v); } catch {} }, []);
  const changeView = (v) => { setView(v); try { localStorage.setItem('shan_admin_bookings_view', v); } catch {} };

  // summary cards (update straight away after an action)
  const month = today.slice(0, 7);
  const sum = useMemo(() => ({
    pending: rows.filter((b) => b.status === 'pending').length,
    upcoming: rows.filter((b) => b.status === 'confirmed' && b.from >= today).length,
    out: rows.filter((b) => b.status === 'confirmed' && b.from <= today && today < b.to).length,
    income: rows.filter((b) => b.status !== 'cancelled' && String(b.from).startsWith(month)).reduce((s, b) => s + receivedOf(b), 0), // money received
  }), [rows, today, month]);

  const counts = useMemo(() => {
    const c = { all: rows.length };
    for (const b of rows) c[b.status] = (c[b.status] || 0) + 1;
    return c;
  }, [rows]);

  const inPeriod = (b) => {
    if (period === 'today') return b.from === today || b.to === today || (b.from <= today && today < b.to);
    if (period === 'week') return b.from <= addDays(today, 6) && b.to >= today;
    if (period === 'upcoming') return b.from >= today;
    if (period === 'month') return String(b.from).startsWith(month) || String(b.to).startsWith(month);
    if (period === 'past') return b.to < today;
    return true;
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const by = {
      newest: (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
      pickup: (a, b) => a.from.localeCompare(b.from),
      total: (a, b) => (b.total || 0) - (a.total || 0),
    }[sort];
    return rows
      .filter((b) => tab === 'all' || b.status === tab)
      .filter(inPeriod)
      .filter((b) => !term || [b.id, b.name, b.phone, b.carName, b.email].some((v) => String(v || '').toLowerCase().includes(term)))
      .sort(by);
  }, [rows, tab, q, period, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const carOf = (b) => cars.find((c) => c.slug === b.car) || null;
  const confirmLink = (b) => waTo(b.phone, confirmationMessage(b, carOf(b)));
  const returnLink = (b) => waTo(b.phone, returnMessage(b, typeof window === 'undefined' ? '' : window.location.origin));
  // WhatsApp message to the customer for these status changes
  const waLinkFor = (b, status) => (status === 'confirmed' ? confirmLink(b) : status === 'completed' ? returnLink(b) : '');

  async function setStatus(b, status) {
    if (status === 'cancelled' && !confirm(`Cancel booking ${b.id} for ${b.name}?`)) return;
    // Confirm and Mark returned also open WhatsApp with a message to the customer. The tab is
    // opened now (while the click still counts) so pop-up blockers allow it; it is filled
    // in once the booking is saved, or closed if saving fails.
    const wa = status === 'confirmed' || status === 'completed' ? window.open('', '_blank') : null;
    setBusy(b.id + status);
    setMsg({ ok: '', err: '' });
    const res = await fetch('/api/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, status }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy('');
    if (!res || !res.ok) {
      wa?.close();
      return setMsg({ ok: '', err: res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not update the booking.' });
    }
    setRows((all) => all.map((x) => (x.id === b.id ? { ...x, status } : x)));
    const url = waLinkFor({ ...b, status }, status);
    if (url) {
      if (wa) { wa.opener = null; wa.location.href = url; }
      const what = status === 'confirmed' ? 'confirmed. WhatsApp opened with a confirmation message' : 'marked as returned. WhatsApp opened with a thank-you message';
      setMsg({ ok: `Booking ${b.id} ${what} for ${b.name} — press Send.`, err: '', wa: wa ? '' : url });
    }
    router.refresh(); // update the sidebar numbers
  }

  // record the advance the customer paid; returns an error message, or '' when saved
  async function saveAdvance(b, amount) {
    const res = await fetch('/api/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, advance: amount }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) return res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not save the advance.';
    setRows((all) => all.map((x) => (x.id === b.id ? { ...x, advance: data.booking.advance } : x)));
    setMsg({ ok: amount > 0 ? `Advance of ${formatLKR(amount)} saved for ${b.id}. Balance to pay: ${formatLKR(balanceOf({ ...b, advance: amount }))}.` : `Advance removed for ${b.id}.`, err: '' });
    return '';
  }

  function exportCsv() {
    const head = ['Ref', 'Requested', 'Status', 'Customer', 'Phone', 'Email', 'Vehicle', 'Pick-up', 'Return', 'Days', 'Location', 'Extras', 'Total (LKR)', 'Advance paid (LKR)', 'Balance (LKR)', 'Notes'];
    const data = list.map((b) => [b.id, b.when, b.status, b.name, b.phone, b.email, b.carName, b.from, b.to, b.days, b.location, (b.extraLabels || []).join('; '), b.total, advanceOf(b), balanceOf(b), b.notes]);
    const csv = [head, ...data].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `shan-bookings-${today}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // branded PDF report of the bookings shown (same filters as the list)
  function exportPdfReport() {
    const cap = (s) => String(s || 'pending').replace(/^./, (c) => c.toUpperCase());
    const parts = [tab === 'all' ? 'All statuses' : cap(tab), PERIODS.find(([k]) => k === period)?.[1] || 'Any date'];
    if (q.trim()) parts.push(`Search: "${q.trim()}"`);
    parts.push(`${list.length} booking${list.length === 1 ? '' : 's'}`);
    const value = list.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + (Number(b.total) || 0), 0);
    const paid = list.filter((b) => b.status !== 'cancelled').reduce((s, b) => s + advanceOf(b), 0);
    return exportPdf({
      title: 'Bookings Report',
      filename: `shan-bookings-${today}.pdf`,
      subtitle: parts.join('  |  '),
      summary: [
        { label: 'Waiting to confirm', value: String(sum.pending) },
        { label: 'Upcoming (confirmed)', value: String(sum.upcoming) },
        { label: 'Cars out today', value: String(sum.out) },
        { label: 'Income this month', value: formatLKR(sum.income) },
      ],
      columns: [
        { header: 'Ref', nowrap: true }, { header: 'Customer', bold: true }, { header: 'Phone', nowrap: true }, { header: 'Vehicle' }, { header: 'Pick-up', nowrap: true }, { header: 'Return', nowrap: true },
        { header: 'Days', align: 'center' }, { header: 'Location' }, { header: 'Extras' }, { header: 'Status' }, { header: 'Total', align: 'right', nowrap: true }, { header: 'Advance', align: 'right', nowrap: true }, { header: 'Balance', align: 'right', nowrap: true },
      ],
      rows: list.map((b) => [b.id, b.name, b.phone, b.carName, niceDate(b.from, { weekday: false, year: true }), niceDate(b.to, { weekday: false, year: true }), b.days, b.location || '-', (b.extraLabels || []).join(', ') || '-', cap(b.status), formatLKR(b.total || 0), advanceOf(b) ? formatLKR(advanceOf(b)) : '-', formatLKR(balanceOf(b))]),
      totals: ['', 'Total (excl. cancelled)', '', '', '', '', '', '', '', '', formatLKR(value), formatLKR(paid), formatLKR(value - paid)],
      status: { col: 9, colors: { Pending: 'amber', Confirmed: 'green', Completed: 'blue', Cancelled: 'red' } },
    });
  }

  function added(b) {
    setRows((all) => [{ ...b, when: 'Just now', extraLabels: [] }, ...all]);
    setAdding(false);
    setMsg({ ok: `Booking ${b.id} for ${b.name} added.`, err: '' });
    router.refresh();
  }

  const actions = (b) => {
    const btn = (status, label, cls, Icon) => (
      <button key={status} className={`adm-act-btn ${cls}`} disabled={!!busy} onClick={() => setStatus(b, status)}>{busy === b.id + status ? '…' : <><Icon /> {label}</>}</button>
    );
    const cancel = (
      <button key="cancel" className="adm-act-icon" disabled={!!busy} onClick={() => setStatus(b, 'cancelled')} title="Cancel booking" aria-label={`Cancel booking ${b.id}`}><X /></button>
    );
    if (b.status === 'pending') return [btn('confirmed', 'Confirm', 'ok', Check), cancel];
    if (b.status === 'confirmed') return [btn('completed', 'Mark returned', 'dark', Car), cancel];
    if (b.status === 'cancelled') return [btn('pending', 'Restore', 'ghost', Clock)];
    return [];
  };

  return (
    <>
      <div className="adm-vsum">
        <button className={`adm-sum-btn ${tab === 'pending' ? 'on' : ''}`} onClick={() => { setTab('pending'); setPeriod('all'); }}>
          <span className="ic warn"><Clock /></span><p><b>{sum.pending}</b><small>Waiting for confirmation</small></p>
        </button>
        <button className={`adm-sum-btn ${tab === 'confirmed' && period === 'upcoming' ? 'on' : ''}`} onClick={() => { setTab('confirmed'); setPeriod('upcoming'); }}>
          <span className="ic ok"><CheckCircle /></span><p><b>{sum.upcoming}</b><small>Upcoming confirmed</small></p>
        </button>
        <button className={`adm-sum-btn ${period === 'today' ? 'on' : ''}`} onClick={() => { setTab('all'); setPeriod('today'); }}>
          <span className="ic"><Car /></span><p><b>{sum.out}</b><small>Cars on rent now</small></p>
        </button>
        <div><span className="ic"><Wallet /></span><p><b className="num">{formatLKR(sum.income)}</b><small>Income this month</small></p></div>
      </div>

      {msg.ok && <p className="admin-ok">{msg.ok}{msg.wa && <> <a href={msg.wa} target="_blank" rel="noreferrer" className="adm-link">Open WhatsApp</a></>}</p>}

      <div className="adm-card adm-panel">
        <div className="adm-toolbar">
          <label className="adm-search"><Search /><input placeholder="Search by name, phone, car or booking ref…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="adm-tool-right">
            <select className="adm-select" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
              {PERIODS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
            <select className="adm-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="newest">Newest first</option>
              <option value="pickup">Pick-up date</option>
              <option value="total">Highest total</option>
            </select>
            <div className="adm-seg" role="group" aria-label="View">
              <button className={view === 'list' ? 'on' : ''} onClick={() => changeView('list')} title="List view" aria-label="List view"><List /></button>
              <button className={view === 'timeline' ? 'on' : ''} onClick={() => changeView('timeline')} title="Timeline view" aria-label="Timeline view"><Calendar /></button>
            </div>
            <ExportMenu onPdf={exportPdfReport} onCsv={exportCsv} disabled={!list.length} />
            <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Plus /> New booking</button>
          </div>
        </div>
        <div className="adm-tabs adm-tabs-wrap">
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label} <em>{counts[k] || 0}</em></button>
          ))}
        </div>
        {msg.err && <p className="err" style={{ margin: '0 0 12px' }}>{msg.err}</p>}

        {view === 'timeline' ? (
          <Timeline cars={cars} rows={rows.filter((b) => b.status !== 'cancelled' && (tab === 'all' || b.status === tab))} today={today} onPick={(b) => { changeView('list'); setTab('all'); setPeriod('all'); setQ(b.id); setOpen(b.id); }} />
        ) : list.length === 0 ? (
          <div className="adm-empty big">
            <span className="adm-empty-ic"><Calendar /></span>
            <b>{rows.length === 0 ? 'No bookings yet' : 'No bookings match these filters'}</b>
            <span>{rows.length === 0 ? 'When customers book on the website, their requests appear here. You can also add a phone booking yourself.' : 'Try another status, date or search.'}</span>
            {rows.length === 0 && <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><Plus /> New booking</button>}
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table adm-bookings adm-cards">
              <thead><tr><th>Booking</th><th>Customer</th><th>Vehicle</th><th>Rental period</th><th>Payment</th><th>Status</th><th>Invoice</th><th className="r">Actions</th></tr></thead>
              <tbody>
                {list.map((b) => (
                  <BookingRow key={b.id} b={b} today={today} open={open === b.id} onToggle={() => setOpen(open === b.id ? null : b.id)} actions={actions(b)} onAdvance={saveAdvance} waLink={waLinkFor(b, b.status)} onInvoice={(bk, type) => setInvoice({ id: bk.id, type })} carImg={carOf(b)?.image || ''} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {view === 'list' && list.length > 0 && <p className="adm-foot-note">Showing {list.length} of {rows.length} bookings · click a booking ref to see all details.</p>}
      </div>

      {adding && <NewBooking cars={cars} today={today} initial={prefill} onClose={() => setAdding(false)} onDone={added} />}
      {invoice && rows.find((x) => x.id === invoice.id) && (
        <InvoiceModal
          b={rows.find((x) => x.id === invoice.id)}
          type={invoice.type}
          car={carOf(rows.find((x) => x.id === invoice.id))}
          onClose={() => setInvoice(null)}
          onCreated={(bk) => { setRows((all) => all.map((x) => (x.id === bk.id ? { ...x, ...bk } : x))); router.refresh(); }}
        />
      )}
    </>
  );
}

function BookingRow({ b, today, open, onToggle, actions, onAdvance, waLink = '', onInvoice, carImg = '' }) {
  const soon = isActive(b) && (b.from === today ? 'Pick-up today' : b.to === today ? 'Return today' : b.from === addDays(today, 1) ? 'Pick-up tomorrow' : '');
  const total = Number(b.total) || 0;
  const paid = b.status === 'completed' || b.paidInFull ? total : Math.min(total, advanceOf(b));
  const due = Math.max(0, total - paid);
  return (
    <>
      <tr className={`adm-brow s-${b.status}${open ? ' is-open' : ''}`}>
        <td className="cm">
          <button className="adm-ref" onClick={onToggle} aria-expanded={open} title="Show details"><Chevron /> <b>{b.id}</b></button>
          <small className="adm-sub adm-when">{b.when}{b.source === 'admin' && <span className="adm-src">Added by admin</span>}</small>
        </td>
        <td data-label="Customer">
          <div className="adm-who">
            <span className="adm-ava" style={{ background: tone(normalizePhone(b.phone)) }} aria-hidden="true">{initials(b.name)}</span>
            <span className="adm-who-t">
              <b title={b.name}>{b.name}</b>
              <a className="adm-sub" href={`tel:${b.phone}`}>{b.phone}</a>
            </span>
          </div>
        </td>
        <td data-label="Vehicle">
          <div className="adm-car">
            {carImg ? <Image src={carImg} alt="" width={100} height={68} sizes="50px" /> : <span className="adm-car-ph"><Car /></span>}
            <span className="adm-who-t">
              <b title={b.carName}>{b.carName}</b>
              {b.location && <small className="adm-sub" title={b.location}>{b.location}</small>}
            </span>
          </div>
        </td>
        <td data-label="Rental period">
          <div className="adm-period"><b>{dayMonth(b.from)}</b><Arrow /><b>{dayMonth(b.to)}</b></div>
          <small className="adm-sub">{weekday(b.from)} – {weekday(b.to)} · {b.days} {b.days === 1 ? 'day' : 'days'}</small>
          {soon && <span className={`adm-soon${b.from === today ? ' now' : ''}`}>{soon}</span>}
        </td>
        <td data-label="Payment" className="num">
          <b className="adm-amt">{formatLKR(total)}</b>
          {b.status !== 'cancelled' && (
            <div className="adm-paid">
              <span className="adm-bar" aria-hidden="true"><i style={{ width: `${total ? Math.round((paid / total) * 100) : 0}%` }} /></span>
              {due === 0 && paid > 0 ? <small className="ok">Fully paid</small>
                : paid > 0 ? <small className="due"><b>{formatLKR(due)}</b> due</small>
                : <small>Not paid yet</small>}
            </div>
          )}
        </td>
        <td data-label="Status"><Badge status={b.status} /></td>
        <td data-label="Invoice"><InvoiceCell b={b} onOpen={onInvoice} /></td>
        <td className={`r ca ${actions.length ? '' : 'empty'}`}>
          <div className="adm-actions">
            {actions}
          </div>
        </td>
      </tr>
      {open && (
        <tr className="adm-detail">
          <td colSpan={8}>
            <div className="adm-detail-grid">
              <div><small>Phone</small><a href={`tel:${b.phone}`}><Phone /> {b.phone}</a></div>
              <div><small>Email</small>{b.email || '—'}</div>
              {b.location && <div><small>Pick-up location</small>{b.location}</div>}
              {b.extraLabels?.length > 0 && <div><small>Extras</small>{b.extraLabels.join(', ')}</div>}
              {b.deposit > 0 && <div><small>Refundable deposit</small>{formatLKR(b.deposit)}</div>}
              <div><small>Requested</small>{b.when}</div>
              <div className="wide"><small>Notes</small>{b.notes || '—'}</div>
            </div>
            {['pending', 'confirmed'].includes(b.status) && <AdvanceBox b={b} onSave={onAdvance} />}
            {waLink && (
              <div className="adm-wa-confirm">
                <span>{b.status === 'completed' ? 'Send the customer a thank-you message on WhatsApp (rental summary, feedback and book again).' : 'Send the customer the booking confirmation on WhatsApp (dates, total, advance and balance).'}</span>
                <a className="btn btn-sm btn-wa" href={waLink} target="_blank" rel="noreferrer"><WhatsApp size={16} /> {b.status === 'completed' ? 'Send thank-you message' : 'Send confirmation'}</a>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

// advance payment: the owner types what the customer paid, the balance is worked out
function AdvanceBox({ b, onSave }) {
  const [val, setVal] = useState(advanceOf(b) ? String(advanceOf(b)) : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const total = Number(b.total) || 0;
  const typed = Math.round(Number(val) || 0);
  const changed = typed !== advanceOf(b);
  async function save(amount) {
    if (amount < 0) return setErr('Please enter a valid amount.');
    if (amount > total) return setErr(`The advance can't be more than the total (${formatLKR(total)}).`);
    setBusy(true);
    setErr('');
    const e = await onSave(b, amount);
    setBusy(false);
    if (e) setErr(e);
    else setVal(amount ? String(amount) : '');
  }
  return (
    <form className="adm-advance" onSubmit={(e) => { e.preventDefault(); save(typed); }}>
      <div className="adm-advance-in">
        <label className="lbl" htmlFor={`adv-${b.id}`}>Advance paid (Rs.)</label>
        <div className="adm-advance-row">
          <input id={`adv-${b.id}`} className="input" type="number" inputMode="numeric" min="0" max={total} step="1" placeholder="0" value={val} onChange={(e) => { setVal(e.target.value.replace(/[^0-9]/g, '')); setErr(''); }} />
          <button className="btn btn-primary btn-sm" disabled={busy || !changed}>{busy ? 'Saving…' : 'Save'}</button>
          {advanceOf(b) > 0 && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => save(0)}>Remove</button>}
        </div>
        {err && <p className="err">{err}</p>}
      </div>
      <div className="adm-advance-sum">
        <div><span>Total</span><b>{formatLKR(total)}</b></div>
        <div><span>Advance paid</span><b>− {formatLKR(Math.min(typed, total))}</b></div>
        <div className="bal"><span>Balance to pay</span><b>{formatLKR(Math.max(0, total - typed))}</b></div>
      </div>
    </form>
  );
}

// Cars down the side, days across the top: who has which car when
function Timeline({ cars, rows, today, onPick }) {
  const DAYS = 14;
  const [start, setStart] = useState(today);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const end = addDays(start, DAYS);
  const visible = cars.filter((c) => !c.hidden || rows.some((b) => b.car === c.slug));
  return (
    <div className="adm-tl-wrap">
      <div className="adm-tl-nav">
        <button className="adm-act" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week">‹ Prev</button>
        <button className="adm-act" onClick={() => setStart(today)} disabled={start === today}>Today</button>
        <button className="adm-act" onClick={() => setStart(addDays(start, 7))} aria-label="Next week">Next ›</button>
        <b>{niceDate(start, { weekday: false })} – {niceDate(addDays(end, -1), { weekday: false, year: true })}</b>
        <span className="adm-tl-legend"><i className="pending" /> Pending <i className="confirmed" /> Confirmed <i className="completed" /> Completed</span>
      </div>
      <div className="adm-table-wrap">
        <div className="adm-tl" style={{ '--days': DAYS }}>
          <div className="adm-tl-row head">
            <div className="adm-tl-car">Vehicle</div>
            {days.map((d, i) => {
              const dt = new Date(d + 'T00:00:00');
              const wk = dt.getDay() === 0 || dt.getDay() === 6;
              return (
                <div key={d} className={`adm-tl-day ${d === today ? 'today' : ''} ${wk ? 'wk' : ''}`} style={{ gridColumn: i + 2 }}>
                  <small>{dt.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>{dt.getDate()}</b>
                </div>
              );
            })}
          </div>
          {visible.map((c) => {
            const mine = rows.filter((b) => b.car === c.slug && b.from < end && b.to > start);
            return (
              <div key={c.slug} className="adm-tl-row">
                <div className="adm-tl-car">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt="" />
                  <span><b>{c.name}</b><small>{formatLKR(c.daily)}/day</small></span>
                </div>
                {days.map((d, i) => <div key={d} className={`adm-tl-cell ${d === today ? 'today' : ''}`} style={{ gridColumn: i + 2 }} />)}
                {mine.map((b) => {
                  const s = Math.max(0, Math.round((new Date(b.from) - new Date(start)) / 864e5));
                  const e = Math.min(DAYS, Math.round((new Date(b.to) - new Date(start)) / 864e5));
                  return (
                    <button
                      key={b.id}
                      className={`adm-tl-bar ${b.status} ${b.from < start ? 'cut-l' : ''} ${b.to > end ? 'cut-r' : ''}`}
                      style={{ gridColumn: `${s + 2} / ${e + 2}` }}
                      title={`${b.id} · ${b.name} · ${niceDate(b.from)} – ${niceDate(b.to)} · ${b.status}`}
                      onClick={() => onPick(b)}
                    >
                      <b>{b.name}</b><small>{b.id}</small>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <p className="adm-foot-note">Each bar is a booking, from pick-up until the day before return. Click a bar to open the booking.</p>
    </div>
  );
}

// "New booking" window for phone / walk-in bookings
function NewBooking({ cars, today, initial, onClose, onDone }) {
  const usable = cars.filter((c) => !c.hidden);
  const [f, setF] = useState({ car: usable[0]?.slug || '', from: addDays(today, 1), to: addDays(today, 4), name: '', phone: '', email: '', notes: '', status: 'confirmed', advance: '', ...(initial || {}) });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const car = cars.find((c) => c.slug === f.car);
  const q = car ? quote(car, f.from, f.to) : null;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: k === 'phone' ? phoneDigits(e.target.value) : e.target.value }));

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    if (!isValidEmail(f.email)) return setErr(EMAIL_RULE);
    if (q && Number(f.advance) > q.total) return setErr(`The advance can't be more than the total (${formatLKR(q.total)}).`);
    setBusy(true);
    setErr('');
    const res = await fetch('/api/admin/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setErr(res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not save the booking.');
    onDone(data.booking);
  }

  return (
    <div className="adm-modal-bg" onClick={onClose}>
      <form className="adm-modal adm-newb" role="dialog" aria-modal="true" aria-label="New booking" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <h2>New booking</h2>
        <p className="adm-muted">For bookings taken by phone, WhatsApp or at the office.</p>
        <div className="adm-newb-grid">
          <div className="form-grid">
            <div className="full"><label className="lbl">Vehicle</label>
              <select className="input" value={f.car} onChange={set('car')} required>
                {usable.map((c) => <option key={c.slug} value={c.slug}>{c.name} — {formatLKR(c.daily)}/day</option>)}
              </select>
            </div>
            <div><label className="lbl">Pick-up date</label><input className="input" type="date" value={f.from} onChange={set('from')} required /></div>
            <div><label className="lbl">Return date</label><input className="input" type="date" value={f.to} min={f.from} onChange={set('to')} required /></div>
            <div><label className="lbl">Customer name</label><input className="input" value={f.name} onChange={set('name')} required /></div>
            <div><label className="lbl">Phone / WhatsApp</label><input className="input" type="tel" inputMode="numeric" pattern="0[0-9]{9}" title="10-digit phone number, e.g. 0712345678" placeholder="07XXXXXXXX" value={f.phone} onChange={set('phone')} required /></div>
            <div className="full"><label className="lbl">Email <span className="note">optional</span></label><input className="input" type="email" pattern={EMAIL_PATTERN} title="Email address, e.g. name@gmail.com" placeholder="name@gmail.com" value={f.email} onChange={set('email')} /></div>
            <div className="full"><label className="lbl">Notes <span className="note">optional</span></label><textarea className="input" rows={2} value={f.notes} onChange={set('notes')} placeholder="ID checked, pick-up place…" /></div>
          </div>
          <aside className="adm-newb-side">
            <h3>Status</h3>
            <div className="adm-seg wide">
              {[['confirmed', 'Confirmed'], ['pending', 'Pending'], ['completed', 'Completed']].map(([k, label]) => (
                <button type="button" key={k} className={f.status === k ? 'on' : ''} onClick={() => setF((x) => ({ ...x, status: k }))}>{label}</button>
              ))}
            </div>
            {q && (
              <div className="adm-newb-total">
                <div><span>{q.days > 0 ? `${q.days} ${q.days === 1 ? 'day' : 'days'} × ${formatLKR(car.daily)}` : 'Choose valid dates'}</span><span>{formatLKR(q.base)}</span></div>
                <div className="tot"><span>Total</span><span>{formatLKR(q.total)}</span></div>
                {Number(f.advance) > 0 && <div><span>Advance paid</span><span>− {formatLKR(Number(f.advance))}</span></div>}
                {Number(f.advance) > 0 && <div className="bal"><span>Balance to pay</span><span>{formatLKR(Math.max(0, q.total - Number(f.advance)))}</span></div>}
              </div>
            )}
            <label className="lbl" style={{ marginTop: 14 }}>Advance paid (Rs.) <span className="note">optional</span></label>
            <input className="input" type="number" inputMode="numeric" min="0" step="1" placeholder="0" value={f.advance} onChange={(e) => setF((x) => ({ ...x, advance: e.target.value.replace(/[^0-9]/g, '') }))} />
          </aside>
        </div>
        {err && <p className="err">{err}</p>}
        <div className="adm-modal-foot">
          <span style={{ flex: 1 }} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn btn-primary btn-sm" disabled={busy || !q || q.days < 1}><Plus /> {busy ? 'Saving…' : 'Add booking'}</button>
        </div>
      </form>
    </div>
  );
}
