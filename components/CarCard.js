import Image from 'next/image';
import Link from 'next/link';
import { formatLKR } from '@/lib/pricing';
import { niceDate } from '@/lib/format';
import { Seat, Gear, Fuel, Arrow } from './Icons';

const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;

// avail comes from lib/availability.js. dates = the customer's searched dates (optional).
// compact = the smaller card used on the home page.
export default function CarCard({ car, query = '', dates = null, compact = false }) {
  const avail = car.avail;
  let state = avail?.state || 'available';
  let note = '';
  if (dates?.from && dates?.to && avail) {
    // the customer searched for dates: answer for those dates
    const clash = (avail.ranges || []).find((r) => overlaps(r.from, r.to, dates.from, dates.to));
    state = clash ? 'booked' : 'available';
    note = clash ? `Booked ${niceDate(clash.from, { weekday: false })} – ${niceDate(clash.to, { weekday: false })}` : 'Free for your dates';
  } else if (state === 'booked') {
    note = `Back on ${niceDate(avail.until)}`;
  } else if (state === 'soon') {
    note = 'Free today';
  }
  const booked = state === 'booked';
  const soon = state === 'soon';
  const short = (d) => niceDate(d, { weekday: false });

  return (
    <Link href={`/fleet/${car.slug}${query}`} className={`car${compact ? ' car-sm' : ''}${booked ? ' is-booked' : ''}`}>
      <div className="car-img">
        <Image src={car.images[0]} alt={`${car.name} ${String(car.type || '').toLowerCase()} for rent in Kurunegala`} fill sizes={compact ? '(max-width: 560px) 80vw, (max-width: 1100px) 50vw, 300px' : '(max-width: 720px) 100vw, 400px'} />
        <span className="badge">{car.type}</span>
        {avail && (
          <span className={`car-avail ${booked ? 'off' : soon ? 'soon' : 'on'}`}>
            <i />{booked ? 'Unavailable' : soon ? `Unavailable ${short(avail.next.from)} – ${short(avail.next.to)}` : 'Available'}
          </span>
        )}
        {note && <span className={`car-avail-note ${booked ? 'off' : 'on'}`}>{note}</span>}
      </div>
      <div className="car-body">
        <div className="car-title"><h3>{car.name}</h3>{car.year > 0 && <span>{car.year}</span>}</div>
        <div className="specs">
          <span><Seat /> {car.seats}</span>
          <span><Gear /> {car.transmission === 'Automatic' ? 'Auto' : 'Manual'}</span>
          <span><Fuel /> {car.fuel}</span>
        </div>
        <div className="car-foot">
          <div className="price num"><b>{formatLKR(car.daily)}</b> <span>/ day</span></div>
          <span className="link">{booked ? 'See free dates' : car.driverOnly ? 'With driver' : 'View car'}{compact && <Arrow />}</span>
        </div>
      </div>
    </Link>
  );
}
