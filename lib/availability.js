// Which cars are free, and when. Server-only.
// A car is "unavailable" only while it has a CONFIRMED booking:
//   admin clicks Confirm → the dates are blocked on the website,
//   admin clicks Mark returned (completed) or Cancel → the car is free again straight away.
// Dates: a booking from 11 Dec to 14 Dec keeps the car out on 11, 12 and 13 Dec; it is free again on 14 Dec.
import { dbEnabled, getDb } from './db';
import { list } from './store';

export const todayLK = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;
const addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

// { slug: [{ from, to }, …] } — confirmed bookings that are not over yet, earliest first
export async function bookedDates() {
  let rows = [];
  try {
    if (dbEnabled) {
      const db = await getDb();
      rows = await db.collection('bookings').find({ status: 'confirmed' }, { projection: { _id: 0, car: 1, from: 1, to: 1 } }).toArray();
    } else {
      rows = (await list('bookings')).filter((b) => b.status === 'confirmed');
    }
  } catch (e) {
    console.error('Could not load bookings for availability:', e.message);
  }
  const today = todayLK();
  const map = {};
  for (const b of rows) if (b.car && b.from && b.to > today) (map[b.car] ||= []).push({ from: b.from, to: b.to });
  for (const k of Object.keys(map)) map[k].sort((a, b) => a.from.localeCompare(b.from));
  return map;
}

// Today's status for one car: { state: 'available', next } or { state: 'booked', until }
export function availabilityOf(ranges = [], day = todayLK()) {
  const now = ranges.find((r) => r.from <= day && day < r.to);
  if (!now) {
    const next = ranges.find((r) => r.from > day) || null;
    // free today, but a confirmed booking starts within the next 2 weeks → show those dates as unavailable
    const soon = !!next && next.from <= addDays(day, 14);
    return { state: soon ? 'soon' : 'available', next, ranges };
  }
  // back-to-back bookings: the car comes back after the last one
  let until = now.to;
  for (let moved = true; moved; ) {
    moved = false;
    for (const r of ranges) if (r.from <= until && r.to > until) { until = r.to; moved = true; }
  }
  return { state: 'booked', until, ranges };
}

// Adds `avail` to each car for the website
export async function withAvailability(cars) {
  const map = await bookedDates();
  const day = todayLK();
  return cars.map((c) => ({ ...c, avail: availabilityOf(map[c.slug], day) }));
}
