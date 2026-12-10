'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { formatLKR } from '@/lib/pricing';
import { niceDate } from '@/lib/format';
import { waTo } from '@/lib/phone';
import { site } from '@/lib/site';
import { Badge, Empty } from './ui';
import ExportMenu from './ExportMenu';
import { exportPdf } from './pdfExport';
import { Search, WhatsApp, Phone, Mail, Users, Wallet, Activity, Plus, X, Car, Calendar } from '../Icons';

const TAGS = {
  vip: { label: 'VIP', cls: 't-vip' },
  repeat: { label: 'Repeat', cls: 't-repeat' },
  new: { label: 'New', cls: 't-new' },
  lead: { label: 'Lead', cls: 't-lead' },
  inactive: { label: 'Inactive', cls: 't-inactive' },
};
const FILTERS = [['all', 'All'], ['vip', 'VIP'], ['repeat', 'Repeat'], ['new', 'New this month'], ['lead', 'Leads'], ['inactive', 'Inactive']];

const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
function tone(key) {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 35% 28%)`;
}

function Avatar({ p, size = 40 }) {
  return <span className="adm-avatar-c" style={{ width: size, height: size, background: tone(p.key), fontSize: size * 0.36 }}>{initials(p.name)}</span>;
}
function Tags({ tags }) {
  return <span className="adm-tags">{tags.map((t) => <span key={t} className={`adm-tag ${TAGS[t].cls}`}>{TAGS[t].label}</span>)}</span>;
}

export default function CustomersAdmin({ people, today }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('recent');
  const [open, setOpen] = useState(null);

  const customers = people.filter((p) => !p.tags.includes('lead'));
  const counts = useMemo(() => {
    const c = { all: people.length };
    for (const p of people) for (const t of p.tags) c[t] = (c[t] || 0) + 1;
    return c;
  }, [people]);
  const paying = customers.filter((p) => p.spent > 0);
  const sum = {
    customers: customers.length,
    repeat: customers.filter((p) => p.bookings >= 2).length,
    newMonth: counts.new || 0,
    avg: paying.length ? Math.round(paying.reduce((s, p) => s + p.spent, 0) / paying.length) : 0,
    leads: counts.lead || 0,
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const by = {
      recent: (a, b) => (b.last || b.messages[0]?.at || '').localeCompare(a.last || a.messages[0]?.at || ''),
      spent: (a, b) => b.spent - a.spent,
      bookings: (a, b) => b.bookings - a.bookings || b.spent - a.spent,
      name: (a, b) => a.name.localeCompare(b.name),
    }[sort];
    return people
      .filter((p) => filter === 'all' || p.tags.includes(filter))
      .filter((p) => !term || [p.name, p.phone, p.email].some((v) => String(v || '').toLowerCase().includes(term)))
      .sort(by);
  }, [people, q, filter, sort]);

  const current = people.find((p) => p.key === open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function exportCsv() {
    const head = ['Name', 'Phone', 'Email', 'Tags', 'Bookings', 'Cancelled', 'Total spent (LKR)', 'First booking', 'Last booking', 'Favourite car', 'Messages'];
    const rows = list.map((p) => [p.name, p.phone, p.email, p.tags.map((t) => TAGS[t].label).join(' '), p.bookings, p.cancelled, p.spent, p.first, p.last, p.favCar, p.messages.length]);
    const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `shan-customers-${today}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // branded PDF report of the customers shown (same filters as the list)
  function exportPdfReport() {
    const parts = [FILTERS.find(([k]) => k === filter)?.[1] || 'All'];
    if (q.trim()) parts.push(`Search: "${q.trim()}"`);
    parts.push(`${list.length} ${list.length === 1 ? 'person' : 'people'}`);
    return exportPdf({
      title: 'Customer Report',
      filename: `shan-customers-${today}.pdf`,
      subtitle: parts.join('  |  '),
      summary: [
        { label: 'Customers', value: String(sum.customers) },
        { label: 'Repeat customers', value: String(sum.repeat) },
        { label: 'New this month', value: String(sum.newMonth) },
        { label: 'Average spend', value: formatLKR(sum.avg) },
      ],
      columns: [
        { header: 'Customer', bold: true }, { header: 'Phone' }, { header: 'Email' }, { header: 'Type' }, { header: 'Bookings', align: 'center' },
        { header: 'Cancelled', align: 'center' }, { header: 'Total spent', align: 'right' }, { header: 'First booking' }, { header: 'Last booking' }, { header: 'Favourite car' },
      ],
      rows: list.map((p) => [p.name, p.phone || '-', p.email || '-', p.tags.map((t) => TAGS[t].label).join(', ') || '-', p.bookings, p.cancelled, formatLKR(p.spent), p.first ? niceDate(p.first, { weekday: false, year: true }) : '-', p.last ? niceDate(p.last, { weekday: false, year: true }) : '-', p.favCar || '-']),
      totals: ['Total', '', '', '', list.reduce((s, p) => s + p.bookings, 0), list.reduce((s, p) => s + p.cancelled, 0), formatLKR(list.reduce((s, p) => s + p.spent, 0)), '', '', ''],
    });
  }

  return (
    <>
      <div className="adm-vsum">
        <div><span className="ic"><Users /></span><p><b>{sum.customers}</b><small>Customers{sum.leads ? ` · ${sum.leads} lead${sum.leads === 1 ? '' : 's'}` : ''}</small></p></div>
        <button className={`adm-sum-btn ${filter === 'repeat' ? 'on' : ''}`} onClick={() => setFilter(filter === 'repeat' ? 'all' : 'repeat')}>
          <span className="ic ok"><Activity /></span><p><b>{sum.repeat}</b><small>Repeat customers{sum.customers ? ` · ${Math.round((sum.repeat / sum.customers) * 100)}%` : ''}</small></p>
        </button>
        <button className={`adm-sum-btn ${filter === 'new' ? 'on' : ''}`} onClick={() => setFilter(filter === 'new' ? 'all' : 'new')}>
          <span className="ic"><Plus /></span><p><b>{sum.newMonth}</b><small>New this month</small></p>
        </button>
        <div><span className="ic"><Wallet /></span><p><b className="num">{formatLKR(sum.avg)}</b><small>Average spend per customer</small></p></div>
      </div>

      <div className="adm-card adm-panel">
        <div className="adm-toolbar">
          <label className="adm-search"><Search /><input placeholder="Search by name, phone or email…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="adm-tool-right">
            <select className="adm-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="recent">Most recent</option>
              <option value="spent">Highest spend</option>
              <option value="bookings">Most bookings</option>
              <option value="name">Name A–Z</option>
            </select>
            <ExportMenu onPdf={exportPdfReport} onCsv={exportCsv} disabled={!list.length} />
          </div>
        </div>
        <div className="adm-tabs adm-tabs-wrap">
          {FILTERS.map(([k, label]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{label} <em>{counts[k] || 0}</em></button>
          ))}
        </div>

        {list.length === 0 ? (
          people.length === 0 ? (
            <div className="adm-empty big">
              <span className="adm-empty-ic"><Users /></span>
              <b>No customers yet</b>
              <span>Customers appear here automatically after their first booking. People who send a message from the Contact page show up as leads.</span>
            </div>
          ) : <Empty>No customers match these filters.</Empty>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table adm-custs adm-cards">
              <thead><tr><th>Customer</th><th>Phone</th><th>Tags</th><th>Bookings</th><th>Total spent</th><th>Last booking</th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.key} className={`clickable ${open === p.key ? 'is-open' : ''}`} onClick={() => setOpen(p.key)}>
                    <td className="cm">
                      <span className="adm-veh">
                        <Avatar p={p} />
                        <span><b>{p.name || 'Unknown'}</b><small className="adm-sub">{p.email || (p.tags.includes('lead') ? 'Sent a message' : 'No email')}</small></span>
                      </span>
                    </td>
                    <td data-label="Phone" className="num">{p.phone}</td>
                    <td data-label="Type"><Tags tags={p.tags} /></td>
                    <td data-label="Bookings">
                      <b className="num">{p.bookings}</b>
                      {p.cancelled > 0 && <small className="adm-sub">{p.cancelled} cancelled</small>}
                    </td>
                    <td data-label="Total spent" className={`num ${p.spent > 0 ? 'adm-price' : 'adm-muted'}`}>{formatLKR(p.spent)}</td>
                    <td data-label="Last booking">{p.last ? niceDate(p.last, { year: true }) : '—'}<small className="adm-sub">{p.lastCar || (p.messages[0] ? `Message ${p.messages[0].when}` : '')}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {list.length > 0 && <p className="adm-foot-note">Showing {list.length} of {people.length} · click a customer to open their profile. VIP = spent Rs. 100,000+ or 3+ bookings · Inactive = no booking in 90 days.</p>}
      </div>

      {current && <Profile p={current} onClose={() => setOpen(null)} />}
    </>
  );
}

// Side panel with one customer's details and history
function Profile({ p, onClose }) {
  return (
    <div className="adm-drawer-bg" onClick={onClose}>
      <aside className="adm-drawer" role="dialog" aria-modal="true" aria-label={p.name} onClick={(e) => e.stopPropagation()}>
        <button className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="adm-prof-head">
          <Avatar p={p} size={64} />
          <div>
            <h2>{p.name || 'Unknown'}</h2>
            <Tags tags={p.tags} />
            <p className="adm-sub">{p.phone}{p.email ? ` · ${p.email}` : ''}</p>
          </div>
        </div>
        <div className="adm-prof-actions">
          <a className="btn btn-sm btn-wa" href={waTo(p.phone, `Hi ${p.name}, this is ${site.fullName}. `)} target="_blank" rel="noreferrer"><WhatsApp size={15} /> WhatsApp</a>
          <a className="btn btn-sm btn-ghost" href={`tel:${p.phone}`}><Phone /> Call</a>
          {p.email && <a className="btn btn-sm btn-ghost" href={`mailto:${p.email}`}><Mail /> Email</a>}
          {p.history.length > 0 && <Link className="btn btn-sm btn-ghost" href={`/admin/bookings?q=${encodeURIComponent(p.phone)}`}><Calendar /> Bookings</Link>}
        </div>

        <div className="adm-prof-stats">
          <div><small>Bookings</small><b className="num">{p.bookings}</b></div>
          <div><small>Total spent</small><b className="num">{formatLKR(p.spent)}</b></div>
          <div><small>Average booking</small><b className="num">{formatLKR(p.avg)}</b></div>
          <div><small>Customer since</small><b>{p.first ? niceDate(p.first, { weekday: false, year: true }) : '—'}</b></div>
        </div>
        {p.favCar && <p className="adm-prof-fav"><Car /> Favourite car: <b>{p.favCar}</b></p>}

        <h3>Booking history</h3>
        {p.history.length === 0 ? (
          <Empty>No bookings yet{p.tags.includes('lead') ? ' — this person has only sent a message.' : '.'}</Empty>
        ) : (
          <ul className="adm-prof-list">
            {p.history.map((h) => (
              <li key={h.id}>
                <i className={`dot d-${h.status}`} />
                <div>
                  <b>{h.carName}</b>
                  <small className="adm-sub">{niceDate(h.from)} → {niceDate(h.to)} · {h.days} {h.days === 1 ? 'day' : 'days'} · {h.id}</small>
                </div>
                <span className="adm-prof-amt">
                  <b className="num">{formatLKR(h.total)}</b>
                  <Badge status={h.status} />
                </span>
              </li>
            ))}
          </ul>
        )}

        {p.messages.length > 0 && (
          <>
            <h3>Messages</h3>
            <ul className="adm-prof-msgs">
              {p.messages.map((m) => (
                <li key={m.id}>
                  <small className="adm-sub">{m.when} · {m.status === 'done' ? 'Replied' : 'New'}</small>
                  <p>{m.message}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}
