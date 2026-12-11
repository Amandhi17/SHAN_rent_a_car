import Link from 'next/link';
import { notFound } from 'next/navigation';
import Gallery from '@/components/Gallery';
import BookingForm from '@/components/BookingForm';
import PopularCard from '@/components/PopularCard';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { niceDate } from '@/lib/format';
import { carSchema, breadcrumbSchema } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { site } from '@/lib/site';

export const dynamic = 'force-dynamic';
import { formatLKR } from '@/lib/pricing';
import { Check, Calendar, Seat, Gear, Fuel, Car } from '@/components/Icons';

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

  const stateCls = avail.state === 'booked' ? 'off' : avail.state === 'soon' ? 'soon' : 'on';
  const stateLabel = avail.state === 'booked' ? `Booked until ${niceDate(avail.until, { weekday: false })}` : avail.state === 'soon' ? 'Free today' : 'Available now';
  const stateNote =
    avail.state === 'booked'
      ? <>You can book it from <strong>{niceDate(avail.until)}</strong>.</>
      : avail.state === 'soon'
        ? <>Booked <strong>{niceDate(avail.next.from, { weekday: false })} – {niceDate(avail.next.to, { weekday: false })}</strong>. Free today and again from <strong>{niceDate(avail.next.to)}</strong>.</>
        : avail.next
          ? <>Free until <strong>{niceDate(avail.next.from)}</strong>. Book early to keep your dates.</>
          : 'Free to book. Pick your dates to see the total price.';

  return (
    <>
      <JsonLd data={[carSchema(car), breadcrumbSchema([['Home', '/'], ['Our cars', '/fleet'], [car.name, `/fleet/${car.slug}`]])]} />
      <div className="wrap">
        <div className="crumbs cd-crumbs"><Link href="/">Home</Link> / <Link href="/fleet">Our cars</Link> / {car.name}</div>
        <div className="detail cd">
          <div className="cd-main">
            <header className="cd-head">
              <div className="cd-chips">
                <span className="cd-type">{car.type}</span>
                <span className={`cd-state ${stateCls}`}><i />{stateLabel}</span>
              </div>
              <h1 className="cd-title">{car.name} {car.year > 0 && <span>{car.year}</span>}</h1>
              {car.summary && <p className="cd-sub">{car.summary}</p>}
            </header>

            <Gallery images={car.images} alt={`${car.name} ${car.type.toLowerCase()} for rent in Kurunegala`} />

            <ul className="cd-specs">
              <li><Seat /><span>Seats</span><b>{car.seats} people</b></li>
              <li><Gear /><span>Gearbox</span><b>{car.transmission}</b></li>
              <li><Fuel /><span>Fuel</span><b>{car.fuel}</b></li>
              <li><Car /><span>Type</span><b>{car.type}</b></li>
            </ul>

            <div className="cd-cards">
              <section className="cd-card">
                <h2>Price &amp; mileage</h2>
                <dl className="cd-rates num">
                  <div><dt>Daily rental price</dt><dd>{formatLKR(car.daily)} <small>/ day</small></dd></div>
                  <div><dt>Mileage included</dt><dd>{car.kmPerDay} km <small>/ day</small></dd></div>
                  <div><dt>Extra km charge</dt><dd>{formatLKR(car.extraKm)} <small>/ km</small></dd></div>
                </dl>
              </section>
              <section className="cd-card">
                <h2>Availability</h2>
                <p className={`cd-avail ${stateCls}`}><i />{stateLabel}</p>
                <p className="cd-note">{stateNote}</p>
                {upcoming.length > 0 && (
                  <div className="cd-booked">
                    <small><Calendar /> Already booked</small>
                    <div>{upcoming.slice(0, 6).map((r) => <span key={r.from + r.to}>{niceDate(r.from, { weekday: false })} – {niceDate(r.to, { weekday: false })}</span>)}</div>
                  </div>
                )}
              </section>
            </div>

            {car.features?.length > 0 && (
              <section className="cd-card cd-feats">
                <h2>Features</h2>
                <ul>{car.features.map((f) => <li key={f}><Check /> {f}</li>)}</ul>
              </section>
            )}
          </div>
          <BookingForm cars={cars} carSlug={car.slug} initial={{ from: sp.from, to: sp.to }} compact />
        </div>
      </div>

      {similar.length > 0 && (
        <section className="section cd-similar">
          <div className="wrap">
            <div className="sec-head"><div><p className="eyebrow">Also consider</p><h2 className="h2">Similar cars</h2></div><Link href="/fleet" className="link">See all cars →</Link></div>
            <div className="grid-pop">{similar.map((c) => <PopularCard key={c.slug} car={c} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
