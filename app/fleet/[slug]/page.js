import Link from 'next/link';
import { notFound } from 'next/navigation';
import Gallery from '@/components/Gallery';
import BookingFormUrl from '@/components/BookingFormUrl';
import PopularCard from '@/components/PopularCard';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { niceDate } from '@/lib/format';
import { carSchema, breadcrumbSchema } from '@/lib/seo';
import { carText } from '@/lib/carText';
import JsonLd from '@/components/JsonLd';
import { site } from '@/lib/site';

export const revalidate = 300; // cached for speed; refreshed when cars or bookings change (lib/refresh.js) and every 5 minutes
import { formatLKR } from '@/lib/pricing';
import { Check, Calendar, Seat, Gear, Fuel, Car, Tag, Home, Chevron } from '@/components/Icons';

const Star = (p) => (<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>);

// every car page is built ahead of time; new cars are built on their first visit
export async function generateStaticParams() {
  return (await getCars().catch(() => [])).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const car = (await getCars()).find((c) => c.slug === slug);
  if (!car) return {};
  const title = `${car.name} for Rent in Kurunegala – ${formatLKR(car.daily)}/day`;
  const description = `Rent the ${car.name} in Kurunegala for ${formatLKR(car.daily)}/day — ${car.seats} seats, ${car.transmission.toLowerCase()}, ${car.fuel.toLowerCase()}, ${car.kmPerDay} km/day included. ${car.driverOnly ? 'With driver.' : 'Self-drive or with driver.'} Book online.`;
  const url = `/fleet/${car.slug}`;
  return {
    title: { absolute: title }, // no business name here, so the price is not cut off in Google
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', images: car.images?.[0] ? [{ url: car.images[0], alt: `${car.name} for rent in Kurunegala` }] : undefined },
    twitter: { card: 'summary_large_image', title, description, images: car.images?.[0] ? [car.images[0]] : undefined },
  };
}

export default async function CarPage({ params }) {
  const { slug } = await params;
  const cars = await withAvailability(await getCars());
  const car = cars.find((c) => c.slug === slug);
  if (!car) notFound();
  const { avail } = car;
  const upcoming = (avail.ranges || []).filter((r) => avail.state !== 'booked' || r.from >= avail.until);

  const similar = cars.filter((c) => c.slug !== car.slug && (c.type === car.type || Math.abs(c.daily - car.daily) < 6000)).slice(0, 4);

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
        <div className="crumbs ct-crumbs cd-crumbs"><Link href="/"><Home /> Home</Link> <Chevron className="ct-sep" /> <Link href="/fleet">Our cars</Link> <Chevron className="ct-sep" /> <span>{car.name}</span></div>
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
                <h2><Tag className="cd-h-ic" /> Price &amp; mileage</h2>
                <dl className="cd-rates num">
                  <div><dt>Daily rental price</dt><dd>{formatLKR(car.daily)} <small>/ day</small></dd></div>
                  <div><dt>Mileage included</dt><dd>{car.kmPerDay} km <small>/ day</small></dd></div>
                  <div><dt>Extra km charge</dt><dd>{formatLKR(car.extraKm)} <small>/ km</small></dd></div>
                </dl>
              </section>
              <section className="cd-card cd-feats">
                <h2><Star className="cd-h-ic" /> Features</h2>
                {car.features?.length > 0 ? (
                  <ul>{car.features.map((f) => <li key={f}><span><Check /></span>{f}</li>)}</ul>
                ) : (
                  <p className="cd-note">{car.seats} seats · {car.transmission} · {car.fuel}</p>
                )}
              </section>
            </div>

            {(avail.state !== 'available' || upcoming.length > 0) && (
              <div className={`cd-availbar ${stateCls}`}>
                <Calendar />
                <p><b>{stateLabel}.</b> {stateNote}</p>
                {upcoming.length > 0 && <div>{upcoming.slice(0, 6).map((r) => <span key={r.from + r.to}>{niceDate(r.from, { weekday: false })} – {niceDate(r.to, { weekday: false })}</span>)}</div>}
              </div>
            )}
          </div>
          <BookingFormUrl cars={cars} carSlug={car.slug} compact />
          {carText[car.slug] && (
            <section className="cd-card cd-about">
              <h2><Car className="cd-h-ic" /> About the {car.name}</h2>
              {carText[car.slug].map((p) => <p key={p}>{p}</p>)}
              <p>{car.driverOnly ? 'This car comes with a driver.' : <>You can <Link href="/self-drive">drive this car yourself</Link>, <Link href="/with-driver">hire it with a driver</Link> or <Link href="/monthly-car-rental">rent it by the month</Link>.</>} Flying in or out? See our <Link href="/airport-transfer">airport transfers</Link>.</p>
            </section>
          )}
        </div>
      </div>

      {similar.length > 0 && (
        <section className="section cd-similar">
          <div className="wrap">
            <div className="sec-head"><div><p className="eyebrow cd-eyebrow">Also consider</p><h2 className="h2">Similar cars</h2></div><Link href="/fleet" className="link">See all cars →</Link></div>
            <div className="grid-pop">{similar.map((c) => <PopularCard key={c.slug} car={c} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
