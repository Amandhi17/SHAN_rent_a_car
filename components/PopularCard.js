import Image from 'next/image';
import Link from 'next/link';
import { formatLKR } from '@/lib/pricing';
import { niceDate } from '@/lib/format';
import { Seat, Gear, Fuel, Arrow, Check } from './Icons';

// The colour, if the car's features list has one ("Colour: Red").
const colourOf = (car) => {
  const f = (car.features || []).find((x) => /^colou?r\s*:/i.test(x));
  return f ? f.split(':')[1].trim() : '';
};

const SWATCH = { red: '#dc2626', maroon: '#7f1d1d', black: '#0a0a0a', white: '#f8fafc', pearl: '#f1f5f9', silver: '#cbd5e1', grey: '#9ca3af', gray: '#9ca3af', blue: '#2563eb', green: '#16a34a', yellow: '#eab308', orange: '#f97316', brown: '#92400e', beige: '#e7d8b8', gold: '#ca8a04' };
const swatch = (name) => SWATCH[Object.keys(SWATCH).find((k) => name.toLowerCase().includes(k))];

// Home page card: big photo, then type + price, name, specs and two clear buttons.
export default function PopularCard({ car, priority = false }) {
  const avail = car.avail;
  const state = avail?.state || 'available';
  const booked = state === 'booked';
  const detail = `/fleet/${car.slug}`;
  const colour = colourOf(car);

  return (
    <article className={`pc${booked ? ' is-booked' : ''}`}>
      <Link href={detail} className="pc-img" aria-label={`${car.name} details`}>
        <Image
          src={car.images[0]}
          alt={`${car.name} ${String(car.type || '').toLowerCase()} for rent in Kurunegala`}
          fill
          quality={90}
          priority={priority}
          sizes="(max-width: 560px) 76vw, (max-width: 820px) 48vw, (max-width: 1100px) 32vw, 320px"
        />
        {avail && (
          <span className={`pc-avail ${booked ? 'off' : state === 'soon' ? 'soon' : 'on'}`}>
            {booked ? `Booked · back ${niceDate(avail.until, { weekday: false })}` : state === 'soon' ? 'Free today' : <><Check /> Available</>}
          </span>
        )}
      </Link>
      <div className="pc-body">
        <div className="pc-top">
          <span className="pc-type">{car.type}</span>
          <div className="pc-price num"><b>{formatLKR(car.daily)}</b><span>/ day</span></div>
        </div>
        <h3><Link href={detail}>{car.name}</Link></h3>
        <ul className="pc-specs">
          <li><Seat /> {car.seats} seats</li>
          <li><Gear /> {car.transmission}</li>
          <li><Fuel /> {car.fuel}</li>
          {colour && <li><span className="pc-dot" style={swatch(colour) ? { background: swatch(colour) } : undefined} aria-hidden="true" />{colour}</li>}
        </ul>
        {car.kmPerDay > 0 && <p className="pc-km">{car.kmPerDay} km / day included · Extra {formatLKR(car.extraKm)} / km</p>}
        <div className="pc-actions">
          <Link href={detail} className="pc-btn ghost">Details</Link>
          <Link href={`/book?car=${car.slug}`} className="pc-btn book">{booked ? 'Check dates' : 'Book now'} <Arrow /></Link>
        </div>
      </div>
    </article>
  );
}
