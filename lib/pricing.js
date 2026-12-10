const DAY = 24 * 60 * 60 * 1000;

export function formatLKR(n) {
  return 'Rs. ' + Math.round(n).toLocaleString('en-LK');
}

export function daysBetween(start, end) {
  if (!start || !end) return 0;
  const a = new Date(start + 'T00:00:00');
  const b = new Date(end + 'T00:00:00');
  const d = Math.round((b - a) / DAY);
  return d > 0 ? d : 0;
}

// Price = daily rate × number of days (the client's rates — no discounts or extras).
export function quote(car, start, end) {
  const days = daysBetween(start, end);
  const base = (Number(car?.daily) || 0) * days;
  return { days, base, total: base };
}
