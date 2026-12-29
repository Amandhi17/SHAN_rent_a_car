'use client';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { quote, formatLKR } from '@/lib/pricing';
import { Check, WhatsApp, Calendar, User, Mail, Users, Arrow, Car, Tag, Pencil, Pin } from './Icons';
import { bookingMessage, openWhatsApp, waLink } from '@/lib/whatsapp';
import { bookingRef } from '@/lib/bookingRef';
import { track } from '@/lib/analytics';
import { phoneDigits, isValidPhone, PHONE_RULE } from '@/lib/phone';
import { isValidEmail, EMAIL_PATTERN, EMAIL_RULE } from '@/lib/email';

const iso = (d) => d.toISOString().slice(0, 10);
const nice = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const niceY = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const Info = (p) => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>);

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
  const [form, setForm] = useState({ name: '', phone: '', email: '', city: '', notes: '' });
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
        id: bookingRef(),
        carName: car.name, from, to, days: q.days,
        total: q.total,
        name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(), city: form.city.replace(/\s+/g, ' ').trim(), notes: form.notes.trim(),
      };
    }

    track('booking_request', { car_name: car.name, days: q.days, value: q.total, currency: 'LKR' });
    openWhatsApp(bookingMessage(booking, car));
    setState({ status: 'done', error: '', booking });
  }

  if (state.status === 'done') {
    const b = state.booking;
    const msg = bookingMessage(b, car);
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
      <div className="full"><label className="lbl" htmlFor="b-city">City / Town (optional)</label><input id="b-city" className="input" maxLength={60} autoComplete="address-level2" placeholder="e.g. Kurunegala" value={form.city} onChange={set('city')} /></div>
      {!compact && <div className="full"><label className="lbl" htmlFor="b-email">Email (optional)</label><input id="b-email" className="input" type="email" pattern={EMAIL_PATTERN} title="Email address, e.g. name@gmail.com" placeholder="name@gmail.com" value={form.email} onChange={set('email')} /></div>}
      {!compact && <div className="full"><label className="lbl" htmlFor="b-notes">Notes (optional)</label><textarea id="b-notes" className="input" rows={3} value={form.notes} onChange={set('notes')} /></div>}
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
      <form className="book-card bc" onSubmit={submit}>
        <div className="bc-price num"><b>{formatLKR(car.daily)}</b> <span>/ day</span></div>
        <div className="bk-grid bc-dates">
          <div><label className="bk-lbl" htmlFor="b-from">Pick-up date</label><input id="b-from" className="input" type="date" value={from} min={iso(today)} onChange={(e) => setFrom(e.target.value)} required /></div>
          <div><label className="bk-lbl" htmlFor="b-to">Return date</label><input id="b-to" className="input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required /></div>
        </div>
        <div className="bk-sum-row num"><span>{formatLKR(car.daily)} × {q.days} {q.days === 1 ? 'day' : 'days'}</span><span>{formatLKR(q.base)}</span></div>
        <div className="bk-sum-total num"><span>Total</span><b>{formatLKR(q.total)}</b></div>
        <div className="bk-sum-km"><span><Car /> {car.kmPerDay} km / day included</span><span><Tag /> Extra km {formatLKR(car.extraKm)}</span></div>
        <h3 className="bc-h"><User /> Your details</h3>
        <label className="bk-lbl" htmlFor="b-name">Full name</label>
        <input id="b-name" className="input" placeholder="Enter your full name" value={form.name} onChange={set('name')} required />
        <label className="bk-lbl bc-gap" htmlFor="b-phone">Phone / WhatsApp</label>
        <div className="bc-phone"><WhatsApp size={18} /><input id="b-phone" className="input" type="tel" inputMode="numeric" pattern="0[0-9]{9}" title="10-digit phone number, e.g. 0712345678" placeholder="07XXXXXXXX" value={form.phone} onChange={set('phone')} required /></div>
        <label className="bk-lbl bc-gap" htmlFor="b-city">City / Town <span className="bc-opt">(optional)</span></label>
        <input id="b-city" className="input" maxLength={60} autoComplete="address-level2" placeholder="e.g. Kurunegala" value={form.city} onChange={set('city')} />
        {clash && (
          <div className="bf-clash" role="alert" style={{ marginTop: 14 }}>
            <b>Not available for these dates</b>
            <span>This car is booked {nice(clash.from)} – {nice(clash.to)}. {clash.from > iso(today) ? `Choose a return date on or before ${nice(clash.from)}, or pick up from ${nice(clash.to)}.` : `You can pick it up from ${nice(clash.to)}.`}</span>
          </div>
        )}
        <button className="bk-wa bc-wa" type="submit" disabled={state.status === 'sending' || q.days < 1 || !!clash}>{state.status === 'sending' ? 'Sending…' : <><WhatsApp size={20} /> Book on WhatsApp</>}</button>
        {state.error && <p className="err">{state.error}</p>}
        <p className="bk-note"><Info /> Your details open in WhatsApp — just press Send. No payment now.</p>
      </form>
    );
  }

  const ok = state.status !== 'sending' && q.days > 0 && !clash;
  return (
    <form className="bk" onSubmit={submit}>
      <div className="bk-main">
        <section className="bk-panel">
          <div className="bk-panel-head">
            <h2><i>1</i>Choose your car</h2>
            <a href="/fleet" className="bk-all">View all cars <Arrow /></a>
          </div>
          <div className="bk-cars">
            {cars.map((c) => (
              <button type="button" key={c.slug} className={`bk-car${slug === c.slug ? ' on' : ''}${c.avail?.state === 'booked' ? ' off' : ''}`} onClick={() => setSlug(c.slug)} aria-pressed={slug === c.slug}>
                <span className="bk-thumb"><Image src={c.images[0]} alt={c.name} fill sizes="110px" /></span>
                <span className="bk-car-txt">
                  <b>{c.name}</b>
                  <span className="num">{formatLKR(c.daily)} / day</span>
                  <small><Users /> {c.seats} seats</small>
                  {c.avail?.state === 'booked' && <em>Booked until {nice(c.avail.until)}</em>}
                </span>
                {slug === c.slug && <span className="bk-tick"><Check /></span>}
              </button>
            ))}
          </div>
        </section>

        <section className="bk-panel">
          <div className="bk-panel-head"><h2><i>2</i>Select dates</h2></div>
          <div className="bk-grid">
            <div><label className="bk-lbl" htmlFor="b-from"><Calendar /> Pick-up date</label><input id="b-from" className="input" type="date" value={from} min={iso(today)} onChange={(e) => setFrom(e.target.value)} required /></div>
            <div><label className="bk-lbl" htmlFor="b-to"><Calendar /> Return date</label><input id="b-to" className="input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} required /></div>
          </div>
        </section>

        <section className="bk-panel">
          <div className="bk-panel-head"><h2><i>3</i>Your details</h2></div>
          <div className="bk-grid">
            <div><label className="bk-lbl" htmlFor="b-name"><User /> Full name</label><input id="b-name" className="input" placeholder="Enter your full name" value={form.name} onChange={set('name')} required /></div>
            <div><label className="bk-lbl" htmlFor="b-phone"><WhatsApp size={16} /> Phone / WhatsApp</label><input id="b-phone" className="input" type="tel" inputMode="numeric" pattern="0[0-9]{9}" title="10-digit phone number, e.g. 0712345678" placeholder="07XXXXXXXX" value={form.phone} onChange={set('phone')} required /></div>
            <div><label className="bk-lbl" htmlFor="b-email"><Mail /> Email (optional)</label><input id="b-email" className="input" type="email" pattern={EMAIL_PATTERN} title="Email address, e.g. name@gmail.com" placeholder="name@gmail.com" value={form.email} onChange={set('email')} /></div>
            <div><label className="bk-lbl" htmlFor="b-city"><Pin /> City / Town (optional)</label><input id="b-city" className="input" maxLength={60} autoComplete="address-level2" placeholder="e.g. Kurunegala" value={form.city} onChange={set('city')} /></div>
            <div className="bk-full"><label className="bk-lbl" htmlFor="b-notes"><Pencil /> Notes (optional)</label><input id="b-notes" className="input" placeholder="Any special request?" value={form.notes} onChange={set('notes')} /></div>
          </div>
        </section>
      </div>

      <aside className="bk-sum">
        <h2>Booking summary</h2>
        <div className="bk-sum-car">
          <span className="bk-sum-img"><Image src={car.images[0]} alt={car.name} fill sizes="140px" /></span>
          <div><b>{car.name}</b><span>{car.type} · {car.transmission} · {car.seats} seats</span></div>
        </div>
        <div className="bk-sum-dates">
          <div><Calendar /><span><small>Pick-up</small><b>{from ? niceY(from) : '—'}</b></span></div>
          <div><Calendar /><span><small>Return</small><b>{to ? niceY(to) : '—'}</b></span></div>
        </div>
        <div className="bk-sum-row num"><span>{formatLKR(car.daily)} × {q.days} {q.days === 1 ? 'day' : 'days'}</span><b>{formatLKR(q.base)}</b></div>
        <div className="bk-sum-km"><span><Car /> {car.kmPerDay} km / day included</span><span><Tag /> Extra km {formatLKR(car.extraKm)}</span></div>
        <div className="bk-sum-total num"><span>Total</span><b>{formatLKR(q.total)}</b></div>
        {clash && (
          <div className="bf-clash" role="alert">
            <b>Not available for these dates</b>
            <span>This car is booked {nice(clash.from)} – {nice(clash.to)}. {clash.from > iso(today) ? `Choose a return date on or before ${nice(clash.from)}, or pick up from ${nice(clash.to)}.` : `You can pick it up from ${nice(clash.to)}.`}</span>
          </div>
        )}
        <button className="bk-wa" type="submit" disabled={!ok}>{state.status === 'sending' ? 'Sending…' : <><WhatsApp size={20} /> Book on WhatsApp <Arrow /></>}</button>
        {state.error && <p className="err">{state.error}</p>}
        <p className="bk-note"><Info /> Your details open in WhatsApp — just press Send. No payment now.</p>
      </aside>
    </form>
  );
}
