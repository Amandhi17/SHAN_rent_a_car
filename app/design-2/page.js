import Image from 'next/image';
import Link from 'next/link';
import { getCars } from '@/lib/carsRepo';
import { site } from '@/lib/site';
import { formatLKR } from '@/lib/pricing';
import { WhatsApp, Phone, Pin, Mail, Clock, Arrow } from '@/components/Icons';
import './d2.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Design preview 2', robots: { index: false } };

const wa = (text) => `https://wa.me/${site.whatsappIntl}?text=${encodeURIComponent(text)}`;

export default async function DesignTwo() {
  const cars = await getCars();
  const hero = cars.find((c) => c.slug === 'toyota-raize') || cars[0];
  const side = cars.filter((c) => c !== hero).slice(0, 2);
  const from = cars.length ? Math.min(...cars.map((c) => c.daily)) : 0;
  const hybrids = cars.filter((c) => /hybrid/i.test(c.fuel)).length;

  return (
    <div className="d2">
      {/* HERO */}
      <section className="d2-hero">
        <div className="wrap d2-hero-grid">
          <div className="d2-hero-copy">
            <p className="d2-kicker"><span /> Kurunegala · Self-drive &amp; with driver</p>
            <h1>Drive <em>better</em>,<br />pay <em>less</em>.</h1>
            <p className="d2-lead">
              {cars.length} well-kept cars, honest daily prices and a team that answers on WhatsApp.
              Pick a car, send us a message — that&apos;s it.
            </p>
            <div className="d2-actions">
              <a href={wa('Hi Shan Rent a Car, I would like to rent a car.')} target="_blank" rel="noreferrer" className="d2-btn d2-btn-gold"><WhatsApp size={18} /> Book on WhatsApp</a>
              <a href="#collection" className="d2-btn d2-btn-line">View the cars <Arrow /></a>
            </div>
            <dl className="d2-stats">
              <div><dt>{cars.length}</dt><dd>cars ready</dd></div>
              {from > 0 && <div><dt>{formatLKR(from)}</dt><dd>from, per day</dd></div>}
              <div><dt>200 km</dt><dd>included daily</dd></div>
            </dl>
          </div>

          {hero && (
            <div className="d2-hero-art">
              <div className="d2-arch">
                <Image src={hero.images[0]} alt={hero.name} fill priority sizes="(max-width: 900px) 80vw, 420px" />
              </div>
              <div className="d2-chip">
                <span>Featured</span>
                <b>{hero.name}</b>
                <i className="num">{formatLKR(hero.daily)} / day</i>
              </div>
              {side.map((c, i) => (
                <div key={c.slug} className={`d2-mini d2-mini-${i}`}>
                  <Image src={c.images[0]} alt={c.name} fill sizes="140px" />
                </div>
              ))}
              <div className="d2-ring" aria-hidden />
            </div>
          )}
        </div>
      </section>

      {/* MARQUEE */}
      <div className="d2-marquee" aria-hidden>
        <div className="d2-marquee-track">
          {[...cars, ...cars].map((c, i) => <span key={c.slug + i}>{c.name}<b>✦</b></span>)}
        </div>
      </div>

      {/* COLLECTION */}
      <section className="d2-section" id="collection">
        <div className="wrap">
          <div className="d2-head">
            <div>
              <p className="d2-kicker"><span /> The collection</p>
              <h2>Choose your ride</h2>
            </div>
            <p className="d2-muted">From city-friendly kei cars to a comfortable SUV — {hybrids} hybrids for low fuel costs.</p>
          </div>

          <div className="d2-grid">
            {cars.map((c, i) => (
              <article key={c.slug} className="d2-card">
                <Link href={`/fleet/${c.slug}`} className="d2-card-img">
                  <Image src={c.images[0]} alt={c.name} fill sizes="(max-width: 640px) 90vw, (max-width: 1000px) 45vw, 280px" />
                  <span className="d2-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="d2-type">{c.type}</span>
                </Link>
                <div className="d2-card-body">
                  <h3>{c.name}</h3>
                  <p className="d2-specs">{c.seats} seats · {c.transmission === 'Automatic' ? 'Auto' : 'Manual'} · {c.fuel}</p>
                  <div className="d2-card-foot">
                    <div className="num"><b>{formatLKR(c.daily)}</b><small>/ day</small></div>
                    <a href={wa(`Hi Shan Rent a Car, I would like to book the ${c.name}. Dates: `)} target="_blank" rel="noreferrer" aria-label={`Book ${c.name} on WhatsApp`} className="d2-wa"><WhatsApp size={18} /></a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* RATE CARD */}
      <section className="d2-section d2-rates">
        <div className="wrap">
          <div className="d2-head">
            <div>
              <p className="d2-kicker"><span /> Rate card</p>
              <h2>Every price, on one page</h2>
            </div>
            <p className="d2-muted">No hidden charges. Mileage over the daily limit is charged per km.</p>
          </div>
          <div className="d2-table-wrap">
            <table className="d2-table num">
              <thead>
                <tr><th>Car</th><th>Seats</th><th>Fuel</th><th>Km / day</th><th>Extra km</th><th>Per day</th><th /></tr>
              </thead>
              <tbody>
                {[...cars].sort((a, b) => a.daily - b.daily).map((c) => (
                  <tr key={c.slug}>
                    <td><Link href={`/fleet/${c.slug}`}>{c.name}</Link></td>
                    <td>{c.seats}</td>
                    <td>{c.fuel}</td>
                    <td>{c.kmPerDay} km</td>
                    <td>{formatLKR(c.extraKm)}</td>
                    <td className="d2-price">{formatLKR(c.daily)}</td>
                    <td><a href={wa(`Hi Shan Rent a Car, I would like to book the ${c.name}. Dates: `)} target="_blank" rel="noreferrer" className="d2-link">Book →</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="d2-section">
        <div className="wrap">
          <div className="d2-head">
            <div>
              <p className="d2-kicker"><span /> How it works</p>
              <h2>Three steps. No paperwork online.</h2>
            </div>
          </div>
          <ol className="d2-steps">
            <li><b>Pick a car</b><p>Browse the collection and choose what suits your trip and budget.</p></li>
            <li><b>Message us on WhatsApp</b><p>Tell us the car and your dates. We confirm availability quickly.</p></li>
            <li><b>Collect &amp; drive</b><p>Bring your licence and ID, pay at pick-up and you&apos;re on the road.</p></li>
          </ol>
        </div>
      </section>

      {/* VISIT */}
      <section className="d2-section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="d2-visit">
            <div className="d2-visit-info">
              <p className="d2-kicker"><span /> Visit us</p>
              <h2>Find us in Kurunegala</h2>
              <ul>
                <li><Pin /><span>{site.address}</span></li>
                <li><Phone /><a href={`tel:+${site.phoneIntl}`}>{site.phone}</a></li>
                <li><Mail /><a href={`mailto:${site.email}`}>{site.email}</a></li>
                {site.hours && <li><Clock /><span>{site.hours}</span></li>}
              </ul>
              <div className="d2-actions">
                <a href={wa('Hi Shan Rent a Car!')} target="_blank" rel="noreferrer" className="d2-btn d2-btn-gold"><WhatsApp size={18} /> WhatsApp us</a>
                <a href={`tel:+${site.phoneIntl}`} className="d2-btn d2-btn-line"><Phone /> Call</a>
              </div>
            </div>
            <div className="d2-map">
              <iframe title="Map" loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&z=16&output=embed`} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
