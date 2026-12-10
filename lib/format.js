// Date helpers shared by the admin pages (Sri Lanka time).
const TZ = 'Asia/Colombo';

// '2026-12-11' → 'Fri 11 Dec'
export function niceDate(iso, { weekday = true, year = false } = {}) {
  if (!iso) return '—';
  return new Date(String(iso).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-GB', {
    ...(weekday ? { weekday: 'short' } : {}), day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}),
  });
}

// ISO timestamp → '10 Dec, 09:15'
export function niceWhen(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
}

// ISO timestamp → '2 hours ago' (server-side only, to avoid clock differences)
export function timeAgo(iso, now = Date.now()) {
  if (!iso) return '';
  const min = Math.max(0, (now - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${Math.floor(min)} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d === 1 ? '' : 's'} ago`;
  return niceDate(iso, { weekday: false });
}
