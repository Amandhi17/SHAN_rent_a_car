// Extra charges on a booking (extra km, driver, late return, fuel, cleaning, damage, other).
// Total to pay = the rental + every extra charge. Safe in the browser and on the server.

// type: [label, unit (or '' for a plain amount), help]
export const CHARGE_TYPES = {
  km: ['Extra km', 'km', 'Kilometres driven over the included mileage'],
  driver: ['Driver', 'day', 'Driver for the rental'],
  late: ['Late return', 'hour', 'Car returned after the agreed time'],
  fuel: ['Fuel', '', 'Fuel top-up'],
  cleaning: ['Cleaning', '', 'Extra cleaning'],
  damage: ['Damage', '', 'Damage or repairs'],
  other: ['Other', '', 'Any other charge'],
};

export const DEFAULT_RATES = { driverDaily: 2500, lateHourly: 500 };

// "40 km", "3 days", "1 hour"
export const qtyText = (n, unit) => `${n} ${unit}${unit === 'km' || Number(n) === 1 ? '' : 's'}`;

// The booking's extra charges. Bookings from before this list kept only a total
// ("extraCharges") or an extra km / other breakdown ("charges"); those are turned into items.
export function chargeItems(b) {
  if (Array.isArray(b.extraItems)) return b.extraItems;
  const out = [];
  const c = b.charges;
  if (c && (Number(c.extraKm) > 0 || Number(c.otherAmount) > 0)) {
    const km = Number(c.extraKm) || 0, rate = Number(c.extraKmRate) || 0;
    if (km * rate > 0) out.push({ id: 'old-km', type: 'km', label: 'Extra km', qty: km, unit: 'km', rate, amount: km * rate, note: '' });
    if (Number(c.otherAmount) > 0) out.push({ id: 'old-other', type: 'other', label: c.otherLabel || 'Other charges', qty: 1, unit: '', rate: Number(c.otherAmount), amount: Number(c.otherAmount), note: '' });
    const rest = (Number(b.extraCharges) || 0) - out.reduce((s, x) => s + x.amount, 0);
    if (rest > 0) out.push({ id: 'old-rest', type: 'other', label: 'Extra charges', qty: 1, unit: '', rate: rest, amount: rest, note: '' });
  } else if (Number(b.extraCharges) > 0) {
    out.push({ id: 'old-extra', type: 'other', label: 'Extra charges', qty: 1, unit: '', rate: Number(b.extraCharges), amount: Number(b.extraCharges), note: '' });
  }
  return out;
}

export const extrasTotal = (items) => items.reduce((s, x) => s + (Number(x.amount) || 0), 0);

// "40 km × Rs. 65" style detail for a charge (plain amounts have none)
export function chargeDetail(x, lkr) {
  if (!x.unit) return '';
  return `${qtyText(Number(x.qty) || 0, x.unit)} × ${lkr(Number(x.rate) || 0)}`;
}
