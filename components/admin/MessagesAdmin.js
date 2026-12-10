'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { waTo } from '@/lib/phone';
import { site } from '@/lib/site';
import { formatLKR } from '@/lib/pricing';
import { Badge } from './ui';
import { WhatsApp, Phone, Check, Search, Mail, CheckCircle, Calendar, Clock, Plus, ArrowLeft, Users } from '../Icons';

const initials = (name) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
function tone(key) {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 50% 45%)`;
}

// Ready-made replies; {name} is filled in automatically
function templates(m, fromPrice) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return [
    ['Thank you', `Hi ${m.name}, thank you for contacting ${site.fullName}! We'll get back to you shortly.`],
    ['Availability', `Hi ${m.name}, thank you for your message. Yes, we have cars available. Could you please send the pick-up date, return date and number of people, and we'll suggest the best car for you.`],
    ['Prices', `Hi ${m.name}, our daily rates start from ${formatLKR(fromPrice)} with 200 km per day included. See all cars and prices here: ${origin}/fleet`],
    ['Documents', `Hi ${m.name}, for self-drive you need a valid driving licence (foreign visitors: international driving permit with your home licence) and your NIC or passport. Payment is made at pick-up.`],
    ['With driver', `Hi ${m.name}, yes, we can provide a driver. Please send your dates and trip details and we'll tell you the driver rate.`],
  ];
}

export default function MessagesAdmin({ initial, stats }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [tab, setTab] = useState('new');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const counts = useMemo(() => ({ new: rows.filter((r) => r.status === 'new').length, done: rows.filter((r) => r.status === 'done').length, all: rows.length }), [rows]);
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows
      .filter((r) => tab === 'all' || r.status === tab)
      .filter((r) => !term || [r.name, r.phone, r.message].some((v) => String(v || '').toLowerCase().includes(term)));
  }, [rows, tab, q]);

  // keep a message selected on wide screens
  useEffect(() => {
    if (!list.some((r) => r.id === sel)) setSel(list[0]?.id || null);
  }, [list, sel]);
  const current = rows.find((r) => r.id === sel);

  async function mark(m, status) {
    setBusy(m.id);
    setErr('');
    const res = await fetch('/api/enquiries', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: m.id, status }) }).catch(() => null);
    setBusy('');
    if (!res || !res.ok) return setErr(res?.status === 401 ? 'Your login has expired. Please log in again.' : 'Could not update the message.');
    setRows((all) => all.map((x) => (x.id === m.id ? { ...x, status } : x)));
    router.refresh();
  }

  return (
    <>
      <div className="adm-vsum">
        <button className={`adm-sum-btn ${tab === 'new' ? 'on' : ''}`} onClick={() => setTab('new')}>
          <span className="ic warn"><Mail /></span><p><b>{counts.new}</b><small>New — waiting for reply</small></p>
        </button>
        <button className={`adm-sum-btn ${tab === 'done' ? 'on' : ''}`} onClick={() => setTab('done')}>
          <span className="ic ok"><CheckCircle /></span><p><b>{counts.done}</b><small>Replied</small></p>
        </button>
        <div><span className="ic"><Calendar /></span><p><b>{stats.week}</b><small>Received in the last 7 days</small></p></div>
        <div><span className="ic"><Clock /></span><p><b>{stats.avgReply}</b><small>Average reply time</small></p></div>
      </div>

      <div className={`adm-card adm-inbox ${mobileOpen ? 'show-detail' : ''}`}>
        {/* list */}
        <div className="adm-inbox-list">
          <div className="adm-inbox-tools">
            <label className="adm-search"><Search /><input placeholder="Search messages…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <div className="adm-tabs">
              {[['new', 'New'], ['done', 'Replied'], ['all', 'All']].map(([k, label]) => (
                <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label} <em>{counts[k]}</em></button>
              ))}
            </div>
          </div>
          {list.length === 0 ? (
            <div className="adm-inbox-empty">
              <span className="adm-empty-ic"><Mail /></span>
              <b>{rows.length === 0 ? 'No messages yet' : tab === 'new' ? 'All caught up!' : 'Nothing here'}</b>
              <span>{rows.length === 0 ? 'Messages sent from the Contact page will appear here.' : tab === 'new' ? 'Every message has been replied to.' : 'Try another tab or search.'}</span>
            </div>
          ) : (
            <ul>
              {list.map((m) => (
                <li key={m.id}>
                  <button className={`adm-inbox-item ${sel === m.id ? 'on' : ''} ${m.status}`} onClick={() => { setSel(m.id); setMobileOpen(true); if (window.innerWidth <= 900) setTimeout(() => document.querySelector('.adm-inbox')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }}>
                    <span className="adm-avatar-c" style={{ width: 40, height: 40, background: tone(m.phone), fontSize: 14 }}>{initials(m.name)}</span>
                    <span className="adm-inbox-txt">
                      <span className="top"><b>{m.name}</b><small>{m.ago}</small></span>
                      <span className="prev">{m.message}</span>
                      <span className="meta">
                        {m.customer ? <span className="adm-tag t-repeat">Customer</span> : <span className="adm-tag t-lead">Lead</span>}
                        {m.status === 'new' && <i className="unread" />}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* selected message */}
        <div className="adm-inbox-detail">
          {current ? <Detail key={current.id} m={current} fromPrice={stats.fromPrice} busy={busy === current.id} err={err} onMark={mark} onBack={() => setMobileOpen(false)} /> : (
            <div className="adm-inbox-empty"><span className="adm-empty-ic"><Mail /></span><b>Select a message</b><span>Choose a message on the left to read and reply.</span></div>
          )}
        </div>
      </div>
    </>
  );
}

function Detail({ m, fromPrice, busy, err, onMark, onBack }) {
  const list = templates(m, fromPrice);
  const [text, setText] = useState(list[0][1]);
  const [autoMark, setAutoMark] = useState(true);
  const send = () => { if (autoMark && m.status === 'new') onMark(m, 'done'); };
  const bookingLink = `/admin/bookings?new=1&name=${encodeURIComponent(m.name)}&phone=${encodeURIComponent(m.phone)}&notes=${encodeURIComponent(`From message: ${String(m.message).slice(0, 200)}`)}`;

  return (
    <div className="adm-msg-view">
      <button className="adm-act adm-inbox-back" onClick={onBack}><ArrowLeft /> All messages</button>
      <header className="adm-msg-head">
        <span className="adm-avatar-c" style={{ width: 52, height: 52, background: tone(m.phone), fontSize: 18 }}>{initials(m.name)}</span>
        <div>
          <h2>{m.name}</h2>
          <p className="adm-sub">{m.phone} · {m.when}</p>
        </div>
        <Badge status={m.status} />
      </header>

      <div className={`adm-msg-who ${m.customer ? 'cust' : 'lead'}`}>
        <Users />
        {m.customer
          ? <span><b>Existing customer</b> · {m.customer.bookings} booking{m.customer.bookings === 1 ? '' : 's'} · {formatLKR(m.customer.spent)} spent{m.customer.lastCar ? ` · last: ${m.customer.lastCar}` : ''}</span>
          : <span><b>New lead</b> · has not booked yet. A quick reply can turn this into a booking.</span>}
      </div>

      <div className="adm-bubble">
        <p>{m.message}</p>
        <small>{m.when}</small>
      </div>

      <div className="adm-reply">
        <div className="adm-reply-head">
          <b>Reply on WhatsApp</b>
          <div className="adm-chips">
            {list.map(([label, t]) => <button key={label} type="button" className={text === t ? 'on' : ''} onClick={() => setText(t)}>{label}</button>)}
          </div>
        </div>
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-label="Reply text" />
        <div className="adm-reply-foot">
          <label className="adm-check-sm"><input type="checkbox" checked={autoMark} onChange={(e) => setAutoMark(e.target.checked)} /> Mark as replied when I send</label>
          <a className="btn btn-sm btn-wa" href={waTo(m.phone, text)} target="_blank" rel="noreferrer" onClick={send}><WhatsApp size={15} /> Send on WhatsApp</a>
        </div>
      </div>
      {err && <p className="err">{err}</p>}

      <div className="adm-msg-actions">
        <a className="btn btn-sm btn-ghost" href={`tel:${m.phone}`}><Phone /> Call</a>
        <Link className="btn btn-sm btn-ghost" href={bookingLink}><Plus /> Create booking</Link>
        <span style={{ flex: 1 }} />
        {m.status === 'new'
          ? <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => onMark(m, 'done')}><Check /> Mark as replied</button>
          : <button className="btn btn-sm btn-ghost" disabled={busy} onClick={() => onMark(m, 'new')}>Mark as new</button>}
      </div>
    </div>
  );
}
