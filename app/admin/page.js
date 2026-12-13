import Image from 'next/image';
import Link from 'next/link';
import { requireAdmin, loadAdminData, dashboardStats, statusOf, isActive } from '@/lib/admin';
import { formatLKR } from '@/lib/pricing';
import { listAll } from '@/lib/store';
import { niceDate } from '@/lib/format';
import { Stat, Badge, Card, Empty } from '@/components/admin/ui';
import { Car, Calendar, CheckCircle, Wallet, Zap, Plus, Tag, Chevron } from '@/components/Icons';

export const metadata = { title: 'Dashboard' };

function greeting() {
  const h = new Date(Date.now() + 330 * 60000).getUTCHours(); // Sri Lanka time
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// A simple home page for the admin: the few numbers that matter, what's coming up, and the cars.
export default async function Dashboard() {
  await requireAdmin();
  const [data, expenses] = await Promise.all([loadAdminData(), listAll('expenses').catch(() => [])]);
  const { cars, bookings, today } = data;
  const s = dashboardStats(data);
  // actual income this month = payments received − expenses (the same figure as the Income Report)
  const spent = expenses.filter((x) => String(x.date).startsWith(today.slice(0, 7))).reduce((t, x) => t + (Number(x.amount) || 0), 0);
  const actual = s.revenue - spent;
  const shown = cars.filter((c) => !c.hidden);

  // pick-ups and returns from today onwards
  const events = [];
  for (const b of bookings.filter(isActive)) {
    if (b.from >= today) events.push({ type: 'Pick-up', date: b.from, b });
    if (b.to >= today && b.from <= today) events.push({ type: 'Return', date: b.to, b });
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  const pickupsToday = events.filter((e) => e.date === today && e.type === 'Pick-up').length;
  const returnsToday = events.filter((e) => e.date === today && e.type === 'Return').length;

  const longDate = new Date(today + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      {/* welcome banner */}
      <section className="adm-hello">
        <div className="adm-hello-txt">
          <p className="adm-hello-date">{longDate}</p>
          <h1>{greeting()}, Admin</h1>
          <p>
            Today: <b>{plural(pickupsToday, 'pick-up')}</b> and <b>{plural(returnsToday, 'return')}</b>.{' '}
            {s.pending > 0 ? <><b>{plural(s.pending, 'booking')}</b> waiting for you to confirm.</> : 'No bookings waiting.'}
          </p>
          <div className="adm-hello-actions">
            <Link href="/admin/bookings?status=pending" className="btn btn-primary btn-sm">
              <Calendar /> Review bookings
            </Link>
            <Link href="/admin/cars?new=1" className="btn btn-ghost btn-sm">
              <Plus /> Add vehicle
            </Link>
          </div>
        </div>
        <div className="adm-hello-img" aria-hidden="true">
          <Image src="/hero-car.jpg" alt="" fill sizes="520px" priority />
        </div>
      </section>

      <div className="adm-stats">
        <Stat icon={Calendar} label="Waiting to confirm" value={s.pending} note={s.pending ? 'Tap to confirm them' : 'All done'} href="/admin/bookings?status=pending" />
        <Stat icon={CheckCircle} label="Cars free today" value={`${s.available} of ${shown.length}`} note={`${plural(s.out, 'car')} out on rent`} href="/admin/cars" />
        <Stat icon={Wallet} label="Actual income this month" value={actual < 0 ? `− ${formatLKR(-actual)}` : formatLKR(actual)} note={`Income ${formatLKR(s.revenue)} − expenses ${formatLKR(spent)}`} href="/admin/reports" />
      </div>

      <div className="adm-grid">
        <div className="adm-stack">
          <Card
            title="Coming up: pick-ups & returns"
            icon={Calendar}
            action={
              <Link href="/admin/bookings" className="adm-link">
                All bookings <Chevron />
              </Link>
            }
          >
            {events.length === 0 ? (
              <Empty>Nothing coming up. New bookings from the website will show here.</Empty>
            ) : (
              <div className="adm-table-wrap">
                <table className="adm-table adm-cards">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>What</th>
                      <th>Customer</th>
                      <th>Car</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.slice(0, 6).map(({ type, date, b }) => (
                      <tr key={type + b.id}>
                        <td className="cm">
                          <b>{date === today ? 'Today' : niceDate(date)}</b>
                        </td>
                        <td data-label="What">
                          <span className={`adm-type ${type === 'Return' ? 'ret' : ''}`}>{type}</span>
                        </td>
                        <td data-label="Customer">
                          {b.name}
                          <small className="adm-sub">{b.phone}</small>
                        </td>
                        <td data-label="Car">{b.carName}</td>
                        <td data-label="Status">
                          <Badge status={statusOf(b)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card
            title="Your cars"
            icon={Car}
            action={
              <Link href="/admin/cars" className="adm-link">
                All cars <Chevron />
              </Link>
            }
          >
            <div className="adm-table-wrap">
              <table className="adm-table adm-cards">
                <thead>
                  <tr>
                    <th>Car</th>
                    <th>Price / day</th>
                    <th>Today</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.slice(0, 6).map((c) => {
                    const st = s.status[c.slug];
                    return (
                      <tr key={c.slug}>
                        <td className="cm">
                          <span className="adm-veh">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <span className="adm-thumb">
                              <img src={c.images[0]} alt="" />
                            </span>
                            <span>
                              <b>{c.name}</b>
                              <small className="adm-sub">{c.type}</small>
                            </span>
                          </span>
                        </td>
                        <td data-label="Price / day" className="adm-price num">{formatLKR(c.daily)}</td>
                        <td data-label="Today">
                          <Badge status={st.state}>{st.state === 'booked' ? `On rent · back ${niceDate(st.until, { weekday: false })}` : st.state === 'available' ? 'Free' : undefined}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {shown.length > 6 && (
              <p className="adm-foot-note">
                Showing 6 of {shown.length} cars ·{' '}
                <Link href="/admin/cars" className="adm-link">
                  see all
                </Link>
              </p>
            )}
          </Card>
        </div>
        <div className="adm-stack">
          <Card title="Quick actions" icon={Zap}>
            <div className="adm-quick">
              <Link href="/admin/bookings?status=pending" className="primary">
                <Calendar /> Confirm bookings {s.pending > 0 && <em className="adm-count">{s.pending}</em>} <Chevron />
              </Link>
              <Link href="/admin/cars?new=1">
                <Plus /> Add a new car <Chevron />
              </Link>
              <Link href="/admin/pricing">
                <Tag /> Change prices <Chevron />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
