import Link from 'next/link';

// Small building blocks for the admin pages (no state, safe on server and client).

export function PageHead({ title, sub, children }) {
  return (
    <div className="adm-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="adm-head-actions">{children}</div>}
    </div>
  );
}

// trend: % change (number), null = new this month, undefined = no trend shown
export function Trend({ value, label = 'vs last month' }) {
  if (value === undefined) return null;
  if (value === null) return <span className="adm-trend up">New <small>{label}</small></span>;
  const cls = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  return <span className={`adm-trend ${cls}`}>{value > 0 ? '↑' : value < 0 ? '↓' : '→'} {Math.abs(value)}% <small>{label}</small></span>;
}

export function Stat({ icon: Icon, label, value, note, href, trend, children }) {
  const body = (
    <>
      <span className="adm-stat-top">
        <span className="adm-stat-icon"><Icon /></span>
        <span className="adm-stat-txt">
          <small>{label}</small>
          <b className="num">{value}</b>
        </span>
      </span>
      {children && <span className="adm-stat-visual">{children}</span>}
      <span className="adm-stat-foot">
        {note && <em>{note}</em>}
        <Trend value={trend} />
      </span>
    </>
  );
  return href ? <Link href={href} className="adm-card adm-stat">{body}</Link> : <div className="adm-card adm-stat">{body}</div>;
}

const LABELS = {
  pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled',
  available: 'Available', booked: 'Booked', hidden: 'Hidden', new: 'New', done: 'Replied',
};

export function Badge({ status, children }) {
  return <span className={`adm-badge b-${status}`}><i />{children || LABELS[status] || status}</span>;
}

export function Empty({ children }) {
  return <div className="adm-empty">{children}</div>;
}

export function Card({ title, icon: Icon, action, children, className = '' }) {
  return (
    <section className={`adm-card adm-panel ${className}`}>
      {title && (
        <div className="adm-panel-head">
          <h2>{Icon && <Icon />} {title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
