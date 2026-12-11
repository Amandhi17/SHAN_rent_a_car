import Link from 'next/link';
import { notFound } from 'next/navigation';
import Gallery from '@/components/Gallery';
import BookingForm from '@/components/BookingForm';
import CarCard from '@/components/CarCard';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { niceDate } from '@/lib/format';
import { carSchema, breadcrumbSchema } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { site } from '@/lib/site';

export const dynamic = 'force-dynamic';
import { formatLKR } from '@/lib/pricing';
import { Check, Calendar } from '@/components/Icons';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const car = (await getCars()).find((c) => c.slug === slug);
  if (!car) return {};
  const title = `${car.name} for Rent in Kurunegala – ${formatLKR(car.daily)}/day`;
  const description = `Rent the ${car.name} in Kurunegala for ${formatLKR(car.daily)}/day — ${car.seats} seats, ${car.transmission.toLowerCase()}, ${car.fuel.toLowerCase()}, ${car.kmPerDay} km/day included. ${car.driverOnly ? 'With driver.' : 'Self-drive or with driver.'} Book online.`;
  const url = `/fleet/${car.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', images: car.images?.[0] ? [{ url: car.images[0], alt: `${car.name} for rent in Kurunegala` }] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: car.images?.[0] ? [car.images[0]] : undefined },
  };
}

export default async function CarPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const cars = await withAvailability(await getCars());
  const car = cars.find((c) => c.slug === slug);
  if (!car) notFound();
  const { avail } = car;
  const upcoming = (avail.ranges || []).filter((r) => avail.state !== 'booked' || r.from >= avail.until);

  const similar = cars.filter((c) => c.slug !== car.slug && (c.type === car.type || Math.abs(c.daily - car.daily) < 6000)).slice(0, 3);

  return (
    <>
      <JsonLd data={[carSchema(car), breadcrumbSchema([['Home', '/'], ['Our cars', '/fleet'], [car.name, `/fleet/${car.slug}`]])]} />
      <div className="wrap">
        <div className="detail">
          <div>
            <div className="crumbs"><Link href="/">Home</Link> / <Link href="/fleet">Our cars</Link> / {car.name}</div>
            <h1 style={{ fontSize: 'clamp(26px,3vw,36px)', marginBottom: 6 }}>{car.name} {car.year > 0 && <span style={{ color: 'var(--muted)', fontWeight: 400 }}>{car.year}</span>}</h1>
            <p className="lead" style={{ marginTop: 0, marginBottom: 18 }}>{car.summary}</p>
            <div className={`avail-box ${avail.state === 'booked' ? 'off' : avail.state === 'soon' ? 'soon' : 'on'}`}>
              <span className="avail-dot" aria-hidden="true" />
              <div className="avail-main">
                {avail.state === 'booked' ? (
                  <><b>Currently unavailable</b><span>Booked until <strong>{niceDate(avail.until)}</strong> — you can book it from that day.</span></>
                ) : avail.state === 'soon' ? (
                  <><b>Unavailable {niceDate(avail.next.from)} – {niceDate(avail.next.to)}</b><span>This car is booked for those dates. It&apos;s <strong>free today</strong> and again from <strong>{niceDate(avail.next.to)}</strong>.</span></>
                ) : (
                  <><b>Available now</b><span>{avail.next ? <>Free until <strong>{niceDate(avail.next.from)}</strong>. Book early to keep your dates.</> : 'Free to book — pick your dates.'}</span></>
                )}
              </div>
              {upcoming.length > 0 && (
                <div className="avail-dates">
                  <small><Calendar /> Already booked</small>
                  <div>{upcoming.slice(0, 6).map((r) => <span key={r.from + r.to}>{niceDate(r.from, { weekday: false })} – {niceDate(r.to, { weekday: false })}</span>)}</div>
                </div>
              )}
            </div>
            <Gallery images={car.images} alt={`${car.name} ${car.type.toLowerCase()} for rent in Kurunegala`} />

            <div className="spec-grid">
              <div><span>Seats</span><b>{car.seats} people</b></div>
              <div><span>Type</span><b>{car.type}</b></div>
              <div><span>Gearbox</span><b>{car.transmission}</b></div>
              <div><span>Fuel</span><b>{car.fuel}</b></div>
            </div>

            <h3 className="h3">Rates</h3>
            <table className="table num">
              <tbody>
                <tr><td>Daily rental price</td><td>{formatLKR(car.daily)} / day</td></tr>
                <tr><td>Daily mileage limit</td><td>{car.kmPerDay} km / day</td></tr>
                <tr><td>Extra km charge</td><td>{formatLKR(car.extraKm)} / km</td></tr>
              </tbody>
            </table>

            {car.features?.length > 0 && (
              <>
                <h3 className="h3">Features</h3>
                <ul className="feat-list">
                  {car.features.map((f) => <li key={f}><Check /> {f}</li>)}
                </ul>
              </>
            )}
          </div>
          <BookingForm cars={cars} carSlug={car.slug} initial={{ from: sp.from, to: sp.to }} compact />
        </div>
      </div>

      {similar.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="sec-head"><div><p className="eyebrow">Also consider</p><h2 className="h2">Similar cars</h2></div></div>
            <div className="grid-cars">{similar.map((c) => <CarCard key={c.slug} car={c} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
