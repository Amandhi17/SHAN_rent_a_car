// Booking references: SHAN-YYMMDD-XXXX, e.g. SHAN-261212-7K3Q.
// The date is the Sri Lanka booking date; the last part is 4 random characters
// (no 0/O or 1/I, so it's easy to read out on the phone). The servers also check
// the new reference against saved bookings, so every reference is unique.
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function bookingRef(now = new Date()) {
  const ymd = new Date(now.getTime() + 330 * 60000).toISOString().slice(2, 10).replace(/-/g, '');
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  return `SHAN-${ymd}-${Array.from(bytes, (b) => CHARS[b % CHARS.length]).join('')}`;
}

// A reference that isn't used by any booking in `rows` yet.
export function uniqueBookingRef(rows = []) {
  const used = new Set(rows.map((r) => r.id));
  let id = bookingRef();
  while (used.has(id)) id = bookingRef();
  return id;
}
