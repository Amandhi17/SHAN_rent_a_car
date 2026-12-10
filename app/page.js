import Image from 'next/image';
import Link from 'next/link';
import SearchBar from '@/components/SearchBar';
import CarCard from '@/components/CarCard';
import { carTypes } from '@/lib/cars';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { site } from '@/lib/site';
import { formatLKR } from '@/lib/pricing';
import { businessSchema, faqSchema } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { Arrow, Phone, WhatsApp, Car } from '@/components/Icons';

export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };

const catPhotos = {
  Hatchback: '/cars/suzuki-swift.jpg',
  Hybrid: '/cars/toyota-prius.jpg',
  Sedan: '/cars/toyota-corolla.jpg',
  SUV: '/cars/toyota-rav4.jpg',
  Luxury: '/cars/toyota-land-cruiser.jpg',
  Van: '/cars/toyota-hiace.jpg',
};

const faqs = [
  ['What do I need to rent a self-drive car?', 'A valid Sri Lankan driving licence, or an international driving permit together with your home licence (we help foreign visitors get the AA Sri Lanka recognition permit). You also need your NIC or passport.'],
  ['How many kilometres are included?', 'Each car includes 200 km per day. Extra kilometres are charged at the rate shown on each car page.'],
  ['Do I pay online?', 'Not at the moment. Book online to reserve the car, we confirm by phone or WhatsApp, and you pay when you collect the car.'],
];

export default async function Home() {
  const cars = await withAvailability(await getCars());
  const featured = cars.slice(0, 6);
  const van = cars.find((c) => /van/i.test(c.type)) || cars[cars.length - 1];
  const types = [...new Set([...carTypes, ...cars.map((c) => c.type)])];

  return (
    <>
      <JsonLd data={[businessSchema(cars), faqSchema(faqs)]} />
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="hero-photo">
            <Image src="/hero-car.jpg" alt="Red Honda SUV for rent at Shan Rent a Car, Kurunegala" fill priority sizes="(max-width: 900px) 100vw, 900px" />
          </div>
          <span className="hero-slash hero-slash-l" />
          <span className="hero-slash hero-slash-r" />
        </div>

        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker">Car rental <i>•</i> Kurunegala <span /></p>
            <h1>Premium car rental <em>in Kurunegala</em></h1>
            <p className="lead">Fair prices, a clean and reliable fleet, and the choice of self-drive or with a driver. Book your car easily and get on the road with confidence.</p>
            <div className="hero-actions">
              <Link href="/fleet" className="btn btn-primary btn-lg">See all cars <Arrow /></Link>
              <a href={`https://wa.me/${site.phoneIntl}`} className="btn btn-outline btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Ask on WhatsApp</a>
            </div>
          </div>
        </div>

        <div className="wrap">
          <div className="hero-stats">
            <div><Car /><p><b className="num">{cars.length}</b><span>Cars in our fleet</span></p></div>
            <div><Phone /><p><b className="num">{site.phone}</b><span>Call or WhatsApp</span></p></div>
          </div>
          <SearchBar />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <div><p className="eyebrow">Browse by type</p><h2 className="h2">What are you driving?</h2></div>
          </div>
          <div className="cats">
            {types.filter((t) => cars.some((c) => c.type === t)).map((t) => {
              const list = cars.filter((c) => c.type === t);
              const min = Math.min(...list.map((c) => c.daily));
              return (
                <Link key={t} href={`/fleet?type=${t}`} className="cat">
                  <div style={{ position: 'relative', aspectRatio: '16/10', borderRadius: 6, overflow: 'hidden' }}>
                    <Image src={list[0].images[0] || catPhotos[t]} alt={`${t} cars for rent in Kurunegala`} fill sizes="200px" style={{ objectFit: 'cover' }} />
                  </div>
                  <b>{t}</b>
                  <span className="num">from {formatLKR(min)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="sec-head">
            <div><p className="eyebrow">Most booked</p><h2 className="h2">Popular cars this month</h2></div>
            <Link href="/fleet" className="link">View all {cars.length} models →</Link>
          </div>
          <div className="grid-cars">
            {featured.map((c) => <CarCard key={c.slug} car={c} />)}
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">How it works</p><h2 className="h2">Booked in a few minutes</h2></div></div>
          <div className="steps">
            <div className="step"><i>01</i><b>Choose a car</b><p>Filter by type, seats or budget. Every price is shown up front.</p></div>
            <div className="step"><i>02</i><b>Pick your dates</b><p>See the total price for your trip before you send.</p></div>
            <div className="step"><i>03</i><b>We confirm</b><p>We call or WhatsApp you to confirm the booking.</p></div>
            <div className="step"><i>04</i><b>Collect &amp; drive</b><p>Pay at pick-up, sign the agreement and you&apos;re on the road.</p></div>
          </div>
        </div>
      </section>

      <section className="section" id="with-driver">
        <div className="wrap split">
          <div className="split-img"><Image src="/lane.jpg" alt="SUV with a driver on a quiet Sri Lankan road" fill sizes="(max-width: 1024px) 100vw, 560px" /></div>
          <div>
            <p className="eyebrow">Chauffeur service</p>
            <h2 className="h2">Rather not drive? Bring one of our drivers.</h2>
            <p className="lead">Any of our cars can be booked with a driver. Message us on WhatsApp and we&apos;ll give you the driver rate for your trip.</p>
            <div className="rate-strip" style={{ marginTop: 22 }}>
              <div><span>With driver</span><b>Ask on WhatsApp</b></div>
              {van && <div><span>{van.seats}-seat {van.name}</span><b className="num">{formatLKR(van.daily)} / day</b></div>}
            </div>
            <Link href="/book" className="btn btn-dark">Book with a driver</Link>
          </div>
        </div>
      </section>

      <section className="section" id="faq" style={{ paddingTop: 0 }}>
        <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 32 }}>
          <div><p className="eyebrow">Good to know</p><h2 className="h2">Questions people ask us</h2></div>
          <div className="faq">
            {faqs.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="section tight" style={{ paddingTop: 0, paddingBottom: 88 }}>
        <div className="wrap">
          <div className="band">
            <div>
              <h2>Landing at the airport? We&apos;ll have the car waiting.</h2>
              <p>Send us your flight number and we&apos;ll meet you at arrivals.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a href={`https://wa.me/${site.phoneIntl}`} className="btn btn-light" target="_blank" rel="noreferrer"><span style={{ background: '#1fa855', borderRadius: 4, display: 'grid', placeItems: 'center', width: 22, height: 22 }}><WhatsApp size={15} /></span> WhatsApp us</a>
              <a href={`tel:+${site.phoneIntl}`} className="btn btn-ghost"><Phone /> {site.phone}</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
