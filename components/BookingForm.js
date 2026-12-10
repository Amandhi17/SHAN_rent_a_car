'use client';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { quote, formatLKR } from '@/lib/pricing';
import { Check, WhatsApp } from './Icons';
import { bookingMessage, openWhatsApp, waLink } from '@/lib/whatsapp';
import { phoneDigits, isValidPhone, PHONE_RULE } from '@/lib/phone';
import { isValidEmail, EMAIL_PATTERN, EMAIL_RULE } from '@/lib/email';

const iso = (d) => d.toISOString().slice(0, 10);
const nice = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

// compact = the sticky card on a car page; otherwise the full /book page
export default function BookingForm({ cars, carSlug, initial = {}, compact = false }) {
  const today = new Date();
  const [slug, setSlug] = useState(carSlug || initial.car || cars[0]?.slug);
  // start with the first free 3 days (skip dates already booked for this car)
  const [start] = useState(() => {
    const plus = (d, n) => iso(new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000));
    const ranges = cars.find((c) => c.slug === slug)?.avail?.ranges || [];
    let s = iso(new Date(today.getTime() + 86400000));
    for (let i = 0; i < 20; i++) {
      const hit = ranges.find((r) => r.from < plus(s, 3) && s < r.to);
      if (!hit) break;
      s = hit.to;
    }
    return { from: s, to: plus(s, 3) };
  });
  const [from, setFrom] = useState(initial.from || start.from);
  const [to, setTo] = useState(initial.to || start.to);
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' });
  const [state, setState] = useState({ status: 'idle', error: '', booking: null });

  const car = cars.find((c) => c.slug === slug);
  const q = useMemo(() => quote(car, from, to), [car, from, to]);
  // confirmed bookings for this car that clash with the chosen dates
  const clash = useMemo(() => (car?.avail?.ranges || []).find((r) => r.from < to && from < r.to), [car, from, to]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: k === 'phone' ? phoneDigits(e.target.value) : e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!isValidPhone(form.phone)) return setState({ status: 'idle', error: PHONE_RULE });
    if (!isValidEmail(form.email)) return setState({ status: 'idle', error: EMAIL_RULE });
    if (q.days < 1) return setState({ status: 'idle', error: 'Return date must be after the pick-up date.' });
    if (clash) return setState({ status: 'idle', error: `The ${car.name} is booked from ${nice(clash.from)} to ${nice(clash.to)}. Please choose other dates.` });
    setState({ status: 'sending', error: '' });

    let booking = null;
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ car: slug, from, to, ...form }),
      });
      const data = await res.json().catch(() => ({}));
      // wrong details or car already booked: show the message and stop
      if (res.status === 400 || res.status === 409) return setState({ status: 'idle', error: data.error });
      if (res.ok) booking = data.booking;
    } catch {
      // network or server problem — carry on, WhatsApp still gets the booking
    }

    // If the server couldn't save it (e.g. on hosting without a database),
    // build the booking here so the customer can still send it on WhatsApp.
    if (!booking) {
      booking = {
        id: 'HC-' + Date.now().toString(36).toUpperCase().slice(-6),
        carName: car.name, from, to, days: q.days,
        total: q.total,
        name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), notes: form.notes.trim(),
      };
    }

    openWhatsApp(bookingMessage(booking));
    setState({ status: 'done', error: '', booking });
  }

  if (state.status === 'done') {
    const b = state.booking;
    const msg = bookingMessage(b);
    return (
      <div className={compact ? 'book-card' : 'panel'}>
        <div className="ok-box">
          <div className="tick"><Check width={28} height={28} /></div>
          <h3>Almost done — send it on WhatsApp</h3>
          <div className="ref">{b.id}</div>
          <p className="note" style={{ fontSize: 15 }}>
            {car.name} · {nice(b.from)} – {nice(b.to)}<br />
            Total <b style={{ color: 'var(--ink)' }}>{formatLKR(b.total)}</b>, paid at pick-up.<br />
            WhatsApp has opened with your booking details — just press <b style={{ color: 'var(--ink)' }}>Send</b>. If it didn&apos;t open, use the button below.
          </p>
          <a className="btn btn-wa btn-block" style={{ marginTop: 18 }} href={waLink(msg)} target="_blank" rel="noreferrer"><WhatsApp size={20} /> Open WhatsApp again</a>
        </div>
      </div>
    );
  }

  const dates = (
    <div className="form-grid">
      <div><label className="lbl" htmlFor="b-from">Pick-up date</label><input id="b-from" className="input" type="date" value={from} min={iso(today)} onChange={(e) => setFrom(e.target.value)} required /></div>
      <div><label className="lbl" htmlFor="b-to">Return date</label><input id="b-to" className="input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required /></div>
    </div>
  );

  const summary = (
    <div className="sum num">
      <div><span>{formatLKR(car.daily)} × {q.days} {q.days === 1 ? 'day' : 'days'}</span><span>{formatLKR(q.base)}</span></div>
      <div className="tot"><span>Total</span><span>{formatLKR(q.total)}</span></div>
      <div style={{ fontSize: 13, color: 'var(--muted)' }}><span>{car.kmPerDay} km / day included</span><span>Extra km {formatLKR(car.extraKm)}</span></div>
    </div>
  );

  const contact = (
    <div className="form-grid">
      <div><label className="lbl" htmlFor="b-name">Full name</label><input id="b-name" className="input" value={form.name} onChange={set('name')} required /></div>
      <div><label className="lbl" htmlFor="b-phone">Phone / WhatsApp</label><input id="b-phone" className="input" type="tel" inputMode="numeric" pattern="0[0-9]{9}" title="10-digit phone number, e.g. 0712345678" placeholder="07XXXXXXXX" value={form.phone} onChange={set('phone')} required /></div>
      {!compact && <div className="full"><label className="lbl" htmlFor="b-email">Email (optional)</label><input id="b-email" className="input" type="email" pattern={EMAIL_PATTERN} title="Email address, e.g. name@gmail.com" placeholder="name@gmail.com" value={form.email} onChange={set('email')} /></div>}
      {!compact && <div className="full"><label className="lbl" htmlFor="b-notes">Flight number or notes (optional)</label><textarea id="b-notes" className="input" rows={3} value={form.notes} onChange={set('notes')} /></div>}
    </div>
  );

  const submitBtn = (
    <>
      {clash && (
        <div className="bf-clash" role="alert">
          <b>Not available for these dates</b>
          <span>This car is booked {nice(clash.from)} – {nice(clash.to)}. {clash.from > iso(today) ? `Choose a return date on or before ${nice(clash.from)}, or pick up from ${nice(clash.to)}.` : `You can pick it up from ${nice(clash.to)}.`}</span>
        </div>
      )}
      <button className="btn btn-wa btn-block" type="submit" disabled={state.status === 'sending' || q.days < 1 || !!clash}>{state.status === 'sending' ? 'Sending…' : <><WhatsApp size={18} /> Book on WhatsApp</>}</button>
      {state.error && <p className="err">{state.error}</p>}
      <p className="note" style={{ marginTop: 10, textAlign: 'center' }}>Your details open in WhatsApp — just press Send. No payment now.</p>
    </>
  );

  if (compact) {
    return (
      <form className="book-card" onSubmit={submit}>
        <div className="price num" style={{ marginBottom: 16 }}><b>{formatLKR(car.daily)}</b> <span>/ day</span></div>
        {dates}
        {summary}
        {contact}
        <div style={{ marginTop: 14 }}>{submitBtn}</div>
      </form>
    );
  }

  return (
    <form className="book-layout" onSubmit={submit}>
      <div>
        <div className="panel">
          <h3><i>1</i>Choose your car</h3>
          <div className="pick">
            {cars.map((c) => (
              <button type="button" key={c.slug} className={`pick-car ${slug === c.slug ? 'on' : ''}`} onClick={() => setSlug(c.slug)}>
                <span className="ph"><Image src={c.images[0]} alt={c.name} fill sizes="84px" /></span>
                <span><b>{c.name}</b><span className="num">{formatLKR(c.daily)} / day · {c.seats} seats</span>{c.avail?.state === 'booked' && <em className="pick-off">Booked until {nice(c.avail.until)}</em>}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="panel"><h3><i>2</i>Dates</h3>{dates}</div>
        <div className="panel"><h3><i>3</i>Your details</h3>{contact}</div>
      </div>
      <aside className="book-card">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 6 }}>
          <span style={{ position: 'relative', width: 96, height: 62, borderRadius: 8, overflow: 'hidden', flex: 'none' }}><Image src={car.images[0]} alt={car.name} fill sizes="96px" style={{ objectFit: 'cover' }} /></span>
          <div><b style={{ fontSize: 17 }}>{car.name}</b><div className="note">{car.type} · {car.transmission} · {car.seats} seats</div></div>
        </div>
        {q.days > 0 && <p className="note" style={{ marginTop: 12 }}>{nice(from)} – {nice(to)}</p>}
        {summary}
        {submitBtn}
      </aside>
    </form>
  );
}
