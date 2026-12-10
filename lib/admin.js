// Server-only helpers for the admin panel: login check, loading data and working out
// the numbers shown on the dashboard. Bookings come from lib/store.js
// (MongoDB, or data/*.json when no database is set).
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { isLoggedIn } from './auth';
import { list } from './store';
import { getCars } from './carsRepo';
import { normalizePhone } from './phone';

export async function requireAdmin() {
  if (!(await isLoggedIn())) redirect('/admin/login');
}

// Today's date in Sri Lanka, as YYYY-MM-DD
export function todayLK() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
}

// cache(): the layout (sidebar counts) and the page read the same data once per request
const safeList = cache(async (name) => {
  try {
    return await list(name);
  } catch (e) {
    console.error(`Could not load ${name}:`, e.message);
    return [];
  }
});
const adminCars = cache(() => getCars({ includeHidden: true }));

export async function loadAdminData() {
  const [cars, bookings] = await Promise.all([adminCars(), safeList('bookings')]);
  return { cars, bookings, today: todayLK() };
}

// Booking statuses: pending → confirmed → completed (car returned), or cancelled
export const statusOf = (b) => b.status || 'pending';
export const isActive = (b) => ['pending', 'confirmed'].includes(statusOf(b));
// a car is "out" (on rent) from the pick-up date until the day before the return date —
// only for confirmed bookings, the same rule the website uses (lib/availability.js)
export const isOut = (b, day) => statusOf(b) === 'confirmed' && b.from <= day && day < b.to;

// For each car: available / booked (until when) / hidden
export function carStatuses(cars, bookings, day) {
  const map = {};
  for (const c of cars) {
    const mine = bookings.filter((b) => b.car === c.slug && statusOf(b) === 'confirmed');
    const now = mine.find((b) => isOut(b, day));
    const next = mine.filter((b) => b.from > day).sort((a, b) => a.from.localeCompare(b.from))[0];
    // back-to-back bookings: the car comes back after the last one
    let until = now?.to;
    for (let moved = !!now; moved; ) {
      moved = false;
      for (const b of mine) if (b.from <= until && b.to > until) { until = b.to; moved = true; }
    }
    map[c.slug] = c.hidden
      ? { state: 'hidden' }
      : now
        ? { state: 'booked', until }
        : { state: 'available', next: next ? next.from : null };
  }
  return map;
}

// Customers = everyone who sent a booking, grouped by phone number
export function customersFrom(bookings) {
  const byPhone = new Map();
  const sorted = [...bookings].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  for (const b of sorted) {
    const key = normalizePhone(b.phone);
    if (!key) continue;
    const c = byPhone.get(key) || { key, name: '', phone: '', email: '', bookings: 0, cancelled: 0, spent: 0, last: '', lastCar: '' };
    c.name = b.name || c.name;
    c.phone = b.phone || c.phone;
    if (b.email) c.email = b.email;
    if (statusOf(b) === 'cancelled') c.cancelled += 1;
    else {
      c.bookings += 1;
      if (String(b.from) >= c.last) { c.last = b.from; c.lastCar = b.carName; }
    }
    c.spent += received(b);
    byPhone.set(key, c);
  }
  return [...byPhone.values()].sort((a, b) => b.last.localeCompare(a.last));
}

// money received for a booking: the full total once the car is returned, otherwise the advance paid
export function received(b) {
  const st = statusOf(b);
  if (st === 'cancelled') return 0;
  if (st === 'completed') return Number(b.total) || 0;
  return Math.max(0, Math.min(Number(b.advance) || 0, Number(b.total) || 0));
}

export function dashboardStats({ cars, bookings, today }) {
  const status = carStatuses(cars, bookings, today);
  const visible = cars.filter((c) => !c.hidden);
  const month = today.slice(0, 7);
  return {
    status,
    cars: cars.length,
    hidden: cars.length - visible.length,
    active: bookings.filter((b) => isActive(b) && b.to >= today).length,
    pending: bookings.filter((b) => statusOf(b) === 'pending').length,
    out: bookings.filter((b) => isOut(b, today)).length,
    available: visible.filter((c) => status[c.slug].state === 'available').length,
    customers: customersFrom(bookings).length,
    // income this month (bookings picked up this month): returned cars count the full total,
    // others count the advance paid so far; cancelled ones are left out
    revenue: bookings
      .filter((b) => statusOf(b) !== 'cancelled' && String(b.from || '').startsWith(month))
      .reduce((s, b) => s + received(b), 0),
  };
}

// Small numbers for the sidebar badges
export async function adminCounts() {
  const bookings = await safeList('bookings');
  return { pending: bookings.filter((b) => statusOf(b) === 'pending').length };
}

// ---------- extra numbers for the dashboard charts ----------
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const lkDate = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10);
const earned = (b) => ['confirmed', 'completed'].includes(statusOf(b));

export function addDays(day, n) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// % change from "before" to "now" (null = no earlier figure to compare with)
export function change(now, before) {
  if (!before) return now ? null : 0;
  return Math.round(((now - before) / before) * 100);
}

export function dashboardInsights({ cars, bookings, today }) {
  // income per month for the last 6 months (confirmed + completed, by pick-up date)
  const [y, m] = today.split('-').map(Number);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    months.push({ key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()], value: 0, count: 0 });
  }
  for (const b of bookings) {
    if (!earned(b)) continue;
    const mo = months.find((x) => String(b.from || '').startsWith(x.key));
    if (mo) { mo.value += Number(b.total) || 0; mo.count += 1; }
  }

  // booking requests received per day, last 14 days
  const perDay = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
    .map((d) => bookings.filter((b) => b.createdAt && lkDate(b.createdAt) === d).length);
  const received = (key) => bookings.filter((b) => b.createdAt && lkDate(b.createdAt).startsWith(key)).length;

  const status = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
  for (const b of bookings) status[statusOf(b)] = (status[statusOf(b)] || 0) + 1;

  // the next 7 days
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i);
    return {
      day,
      pickups: bookings.filter((b) => isActive(b) && b.from === day).length,
      returns: bookings.filter((b) => isActive(b) && b.to === day).length,
      out: bookings.filter((b) => isOut(b, day)).length,
    };
  });

  // most booked cars
  const byCar = {};
  for (const b of bookings) {
    if (statusOf(b) === 'cancelled') continue;
    const c = (byCar[b.car] ||= { slug: b.car, name: b.carName, count: 0, revenue: 0 });
    c.count += 1;
    if (earned(b)) c.revenue += Number(b.total) || 0;
  }
  const top = Object.values(byCar).sort((a, b) => b.count - a.count || b.revenue - a.revenue).slice(0, 5);

  const types = {};
  for (const c of cars) types[c.type] = (types[c.type] || 0) + 1;

  return {
    months,
    perDay,
    bookingsThis: received(months[5].key),
    bookingsPrev: received(months[4].key),
    revenueThis: months[5].value,
    revenuePrev: months[4].value,
    status,
    week,
    top,
    types: Object.entries(types).sort((a, b) => b[1] - a[1]),
  };
}

// Per car: bookings, income and how many days it was out this month
export function carStats(cars, bookings, today) {
  const month = today.slice(0, 7);
  const first = month + '-01';
  const daysInMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  const map = {};
  for (const c of cars) map[c.slug] = { bookings: 0, revenue: 0, monthDays: 0, usage: 0 };
  for (const b of bookings) {
    const s = map[b.car];
    if (!s || statusOf(b) === 'cancelled') continue;
    s.bookings += 1;
    if (earned(b)) s.revenue += Number(b.total) || 0;
    for (let i = 0; i < daysInMonth; i++) {
      const d = addDays(first, i);
      if (b.from <= d && d < b.to) s.monthDays += 1;
    }
  }
  for (const s of Object.values(map)) s.usage = Math.min(100, Math.round((s.monthDays / daysInMonth) * 100));
  return map;
}

// Customers with their full booking history and tags
export function customerProfiles(bookings, today) {
  const people = new Map();
  const get = (phone, name) => {
    const key = normalizePhone(phone);
    if (!key) return null;
    if (!people.has(key)) people.set(key, { key, name: name || '', phone, email: '', bookings: 0, cancelled: 0, spent: 0, first: '', firstAt: '', last: '', lastCar: '', history: [] });
    return people.get(key);
  };
  const sorted = [...bookings].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  for (const b of sorted) {
    const p = get(b.phone, b.name);
    if (!p) continue;
    p.name = b.name || p.name;
    p.phone = b.phone || p.phone;
    if (b.email) p.email = b.email;
    const st = statusOf(b);
    p.history.push({ id: b.id, carName: b.carName, car: b.car, from: b.from, to: b.to, days: b.days, total: Number(b.total) || 0, status: st });
    if (st === 'cancelled') { p.cancelled += 1; continue; }
    p.bookings += 1;
    p.spent += received(b); // advances paid + returned cars
    if (!p.first || b.from < p.first) p.first = b.from;
    if (!p.firstAt) p.firstAt = String(b.createdAt || '').slice(0, 10);
    if (String(b.from) >= p.last) { p.last = b.from; p.lastCar = b.carName; }
  }
  const month = today.slice(0, 7);
  const ninetyAgo = addDays(today, -90);
  return [...people.values()].map((p) => {
    const counts = {};
    for (const h of p.history) if (h.status !== 'cancelled') counts[h.carName] = (counts[h.carName] || 0) + 1;
    const favCar = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    const tags = [];
    if (p.spent >= 100000 || p.bookings >= 3) tags.push('vip');
    if (p.bookings >= 2) tags.push('repeat');
    if (p.bookings > 0 && p.firstAt.startsWith(month)) tags.push('new');
    if (p.last && p.last < ninetyAgo) tags.push('inactive');
    p.history.sort((a, b) => String(b.from).localeCompare(String(a.from)));
    return { ...p, favCar, tags, avg: p.bookings ? Math.round(p.spent / p.bookings) : 0 };
  });
}
