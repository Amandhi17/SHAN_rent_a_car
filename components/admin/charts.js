// Small SVG charts for the admin dashboard (no chart library needed).
import { formatLKR } from '@/lib/pricing';

const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)));
function niceMax(max) {
  const p = 10 ** Math.floor(Math.log10(max));
  const n = max / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

// Vertical bars, e.g. income per month
export function BarChart({ data, empty, money = true }) {
  const W = 640, H = 240, L = 52, R = 10, T = 22, B = 30;
  const iw = W - L - R, ih = H - T - B;
  const max = Math.max(0, ...data.map((d) => d.value));
  const top = max ? niceMax(max) : 4;
  const step = iw / data.length;
  const bw = Math.min(46, step * 0.52);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div className="adm-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Income per month">
        <defs>
          <linearGradient id="barRed" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#60a5fa" />
            <stop offset="1" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = T + ih - ih * t;
          return (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y} y2={y} stroke="#e5e7eb" strokeDasharray={t ? '3 5' : undefined} />
              {(max > 0 || t === 0) && <text x={L - 10} y={y + 4} textAnchor="end" fontSize="11" fill="#6b7280">{money ? short(top * t) : Math.round(top * t)}</text>}
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = max ? (d.value / top) * ih : 0;
          const x = L + step * i + (step - bw) / 2;
          const last = i === data.length - 1;
          return (
            <g key={d.key || d.label}>
              <title>{`${d.label}: ${money ? formatLKR(d.value) : d.value}${d.count != null ? ` · ${d.count} booking${d.count === 1 ? '' : 's'}` : ''}`}</title>
              <rect x={x} y={T} width={bw} height={ih} rx="7" fill="rgba(15,23,42,.035)" />
              {h > 0 && <rect x={x} y={T + ih - h} width={bw} height={h} rx="7" fill="url(#barRed)" opacity={last ? 1 : 0.55} />}
              {h > 0 && <text x={x + bw / 2} y={T + ih - h - 7} textAnchor="middle" fontSize="11" fontWeight="600" fill="#111827">{money ? short(d.value) : d.value}</text>}
              <text x={x + bw / 2} y={H - 9} textAnchor="middle" fontSize="12" fill={last ? '#111827' : '#6b7280'} fontWeight={last ? 600 : 400}>{d.label}</text>
            </g>
          );
        })}
      </svg>
      {max === 0 && empty && <div className="adm-chart-empty">{empty}</div>}
    </div>
  );
}

// Ring chart with a legend, e.g. bookings by status
export function Donut({ segments, centre, sub }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 52, c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="adm-donut">
      <svg viewBox="0 0 140 140" role="img" aria-label="Bookings by status">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#eceef2" strokeWidth="16" />
        {total > 0 && segments.filter((s) => s.value > 0).map((s) => {
          const len = (s.value / total) * c;
          const el = <circle key={s.label} cx="70" cy="70" r={r} fill="none" stroke={s.color} strokeWidth="16" strokeDasharray={`${Math.max(len - 2, 0.1)} ${c}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)"><title>{`${s.label}: ${s.value}`}</title></circle>;
          offset += len;
          return el;
        })}
        <text x="70" y="68" textAnchor="middle" fontSize="26" fontWeight="700" fill="#111827">{centre ?? total}</text>
        <text x="70" y="88" textAnchor="middle" fontSize="11" fill="#6b7280">{sub}</text>
      </svg>
      <ul>
        {segments.map((s) => (
          <li key={s.label}><i style={{ background: s.color }} />{s.label}<b className="num">{s.value}</b><span>{total ? Math.round((s.value / total) * 100) : 0}%</span></li>
        ))}
      </ul>
    </div>
  );
}

// Tiny trend line for stat cards
export function Sparkline({ values }) {
  const W = 120, H = 36;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * W, H - 4 - (v / max) * (H - 8)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  return (
    <svg className="adm-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgba(37,99,235,.25)" />
          <stop offset="1" stopColor="rgba(37,99,235,0)" />
        </linearGradient>
      </defs>
      <path d={`${line} L${W} ${H} L0 ${H}Z`} fill="url(#sparkFill)" />
      <path d={line} fill="none" stroke="#2563eb" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Percentage ring, e.g. how much of the fleet is out today
export function Ring({ value, label }) {
  const r = 46, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <svg className="adm-ring" viewBox="0 0 120 120" role="img" aria-label={`${label}: ${v}%`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="#eceef2" strokeWidth="12" />
      {v > 0 && <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ringRed)" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 60 60)" />}
      <defs>
        <linearGradient id="ringRed" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <text x="60" y="62" textAnchor="middle" fontSize="24" fontWeight="700" fill="#111827">{v}%</text>
      <text x="60" y="80" textAnchor="middle" fontSize="10.5" fill="#6b7280">{label}</text>
    </svg>
  );
}
