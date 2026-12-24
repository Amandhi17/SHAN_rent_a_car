import Image from 'next/image';
import Link from 'next/link';
import SearchBar from '@/components/SearchBar';
import PopularCard from '@/components/PopularCard';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { site } from '@/lib/site';
import GoogleReviews from '@/components/GoogleReviews';
import { waLink, driverEnquiryMessage } from '@/lib/whatsapp';
import { businessSchema, faqSchema } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { Arrow, WhatsApp, Car, Wheel, Shield, Pin, Plane, Users, Bag, Calendar } from '@/components/Icons';

// Trips we do with a driver (home page, chauffeur section)
const driverServices = [
  [Plane, 'Airport transfers', 'Pick-up and drop at Katunayake airport'],
  [Car, 'Colombo transfers', 'Door-to-door trips to and from Colombo'],
  [Users, 'Family tours', 'Relaxed trips for the whole family'],
  [Pin, 'City tours', 'See Kurunegala and nearby places'],
  [Bag, 'Company tours', 'Staff trips, outings and business travel'],
  [Calendar, 'Weddings & events', 'A clean car and driver for your day'],
];

export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };

const faqs = [
  ['What do I need to rent a self-drive car?', 'A valid Sri Lankan driving licence, or an international driving permit together with your home licence (we help foreign visitors get the AA Sri Lanka recognition permit). You also need your NIC or passport.'],
  ['Is a security deposit required?', 'Yes, a security deposit is required for self-drive rentals. The amount depends on the vehicle you choose. Instead of a cash deposit, you may leave your motorcycle with its ownership documents as security, subject to verification and approval. Contact us on WhatsApp and we will tell you the deposit for your vehicle.'],
  ['Can I rent a car without a driver?', 'Yes. Every car in our fleet is available for self-drive. Bring your driving licence, NIC or passport, and the deposit we agree when you book. If you would rather not drive, we can provide a driver with the same car.'],
  ['How much does it cost?', 'Each car has its own daily rate, shown on the Our Cars page, and your total is worked out from the dates you choose. Extra kilometres, a driver or other extras are added on top. Send a booking request or message us on WhatsApp for an exact quote.'],
  ['How many kilometres are included?', 'Each car includes 200 km per day. Extra kilometres are charged at the rate shown on each car page.'],
  ['Do I pay online?', 'Not at the moment. Book online to reserve the car, we confirm by phone or WhatsApp, and you pay when you collect the car.'],
  ['What are your opening hours?', 'We are open 24 hours a day, 7 days a week. Call or WhatsApp us at any time.'],
  ['Do you do airport pick-ups?', 'Yes. We pick up and drop off at Katunayake (Bandaranaike International) Airport. Share your flight number and arrival time when you book, and we will arrange the pick-up.'],
];

export default async function Home() {
  const cars = await withAvailability(await getCars());
  const featured = cars.slice(0, 8);

  return (
    <>
      <JsonLd data={[businessSchema(cars), faqSchema(faqs)]} />
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="hero-photo">
            <Image src="/hero-audi.jpg" alt="Red car at night: Shan Rent a Car, Kurunegala" fill priority quality={90} sizes="(max-width: 900px) 100vw, 860px" />
          </div>
        </div>

        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker"><i aria-hidden="true">///</i> Car rental in Kurunegala <span /></p>
            <h1>Reliable Car Rental <em>in Kurunegala</em></h1>
            <p className="lead">Fair prices, a clean and well-maintained fleet, and the option of self-drive or with a driver. Book your car easily and enjoy a smooth, comfortable journey in and around Kurunegala.</p>
            <div className="hero-actions">
              <Link href="/fleet" className="btn btn-primary btn-lg">See all cars <Arrow /></Link>
              <a href={`https://wa.me/${site.whatsappIntl}`} className="btn btn-outline btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Ask on WhatsApp</a>
            </div>
          </div>
        </div>

        <div className="wrap">
          <div className="hero-stats">
            <div><Car /><p><b className="num">{cars.length}</b><span>Cars in our fleet</span></p></div>
            <div><Wheel /><p><strong>Self-drive or</strong><strong>with driver</strong></p></div>
            <div><Shield /><p><strong>Clean &amp;</strong><strong>well-maintained</strong></p></div>
            <div><Pin /><p><strong>Based in</strong><strong>Kurunegala</strong></p></div>
          </div>
          <SearchBar />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head">
            <div><p className="eyebrow">Most booked</p><h2 className="h2">Popular cars this month</h2></div>
            <Link href="/fleet" className="link">View all {cars.length} models →</Link>
          </div>
          <div className="grid-pop">
            {featured.map((c) => <PopularCard key={c.slug} car={c} />)}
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
            <ul className="drv-services" aria-label="Services with a driver">
              {driverServices.map(([Icon, title, sub]) => (
                <li key={title}><span className="drv-ic"><Icon /></span><span><b>{title}</b><small>{sub}</small></span></li>
              ))}
            </ul>
            <p className="drv-more">…and any other trip you have in mind — just ask us.</p>
            <a href={waLink(driverEnquiryMessage())} className="btn btn-dark" style={{ marginTop: 22 }} target="_blank" rel="noreferrer"><WhatsApp size={18} /> Book with a driver</a>
          </div>
        </div>
      </section>

      <GoogleReviews />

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
    </>
  );
}
