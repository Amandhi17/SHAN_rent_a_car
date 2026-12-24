import Image from 'next/image';
import Link from 'next/link';
import PopularCard from '@/components/PopularCard';
import JsonLd from '@/components/JsonLd';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { site } from '@/lib/site';
import { waLink, driverEnquiryMessage } from '@/lib/whatsapp';
import { breadcrumbSchema, faqSchema, ogImage, siteUrl, abs } from '@/lib/seo';
import { Home, WhatsApp, Phone, Plane, Car, Users, Pin, Bag, Calendar, Shield, Clock, Wheel, Arrow } from '@/components/Icons';

// /with-driver: car hire with a driver (chauffeur) from Kurunegala.
// Its own page so Google can show it for "car with driver Kurunegala", "airport transfer Kurunegala" and similar searches.
export const revalidate = 300; // cached for speed; refreshed when cars or bookings change (lib/refresh.js) and every 5 minutes

const title = 'Car Hire with Driver in Kurunegala – Airport Transfers & Tours';
const description = `Hire a car with a driver from Kurunegala: airport transfers to Katunayake, Colombo trips, family and company tours, weddings and island-wide travel. Call or WhatsApp ${site.phone}.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: '/with-driver' },
  openGraph: { title: `${title} | ${site.fullName}`, description, url: '/with-driver', images: [ogImage] },
};

const services = [
  [Plane, 'Airport transfers', 'Pick-up and drop-off at Katunayake (Bandaranaike International) Airport. Send your flight number and arrival time and your driver will be there.', '/airport-transfer'],
  [Car, 'Colombo transfers', 'Door-to-door trips between Kurunegala and Colombo for meetings, hospital visits, shopping or catching a train or flight.'],
  [Users, 'Family tours', 'Relaxed day trips and holidays for the whole family, with stops whenever you need them.'],
  [Pin, 'City tours', 'See Kurunegala and nearby places such as Kandy, Dambulla and Sigiriya without worrying about the road.'],
  [Bag, 'Company tours', 'Staff trips, outings and business travel, with one car or several.'],
  [Calendar, 'Weddings & events', 'A clean, well-kept car and a driver for your wedding, homecoming or special day.'],
];

const reasons = [
  [Shield, 'Local drivers', 'Drivers who know the roads of Kurunegala and the rest of Sri Lanka, so you can relax on the way.'],
  [Wheel, 'Choose any car', 'Every car in our fleet can be booked with a driver, from small hatchbacks to vans for groups.'],
  [Clock, 'Open 24 hours', 'Early flights and late arrivals are no problem. Call or WhatsApp us at any time.'],
];

const faqs = [
  ['Can I book any car with a driver?', 'Yes. Every car in our fleet can be booked with a driver. Choose the car that suits your group and luggage, and tell us you need a driver.'],
  ['How much does a car with a driver cost?', 'The price is the daily rate of the car plus the driver charge. The driver charge depends on your trip, such as the distance, the number of days and the time of day. Message us on WhatsApp with your trip details for an exact quote.'],
  ['Do you do airport pick-ups and drop-offs?', 'Yes. We pick up and drop off at Katunayake (Bandaranaike International) Airport, at any time of the day or night. Share your flight number and arrival time when you book.'],
  ['Can you take us on a tour around Sri Lanka?', 'Yes. We do day trips and tours of several days to places across the island. Tell us where you want to go and for how many days, and we will plan the trip with you.'],
  ['How do I book a car with a driver?', `Message us on WhatsApp or call ${site.phone} with your dates, pick-up place and where you are going. We will confirm the car, the driver and the price.`],
];

function serviceSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs('/with-driver')}#service`,
    name: 'Car hire with driver',
    serviceType: 'Car rental with driver (chauffeur service)',
    description,
    url: abs('/with-driver'),
    provider: { '@type': 'AutoRental', '@id': `${siteUrl()}/#business`, name: site.fullName, telephone: `+${site.phoneIntl}` },
    areaServed: ['Kurunegala', 'Colombo', 'Bandaranaike International Airport', 'Kandy', 'Sri Lanka'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Trips with a driver',
      itemListElement: services.map(([, name]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name } })),
    },
  };
}

export default async function WithDriverPage() {
  const cars = await withAvailability(await getCars().catch(() => []));
  const wa = waLink(driverEnquiryMessage());

  return (
    <>
      <JsonLd data={[serviceSchema(), faqSchema(faqs), breadcrumbSchema([['Home', '/'], ['With driver', '/with-driver']])]} />
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/lane.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> / <span>With driver</span></div>
          <h1 className="ct-title">Car hire <b>with driver</b><i aria-hidden="true" /></h1>
          <p className="ct-lead">Sit back and enjoy the trip. Book any of our cars with one of our drivers, for airport transfers, tours and every journey in between, from Kurunegala to anywhere in Sri Lanka.</p>
          <div className="hero-actions wd-actions">
            <a href={wa} className="btn btn-primary btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Get a quote on WhatsApp</a>
            <a href={`tel:+${site.phoneIntl}`} className="btn btn-outline btn-lg"><Phone /> {site.phone}</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Our services</p><h2 className="h2">Trips we do with a driver</h2></div></div>
          <ul className="wd-grid">
            {services.map(([Icon, name, text, href]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{href ? <Link href={href}>{name}</Link> : name}</h3><p>{text}</p></li>
            ))}
          </ul>
          <p className="drv-more">…and any other trip you have in mind. Just ask us.</p>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Why book with us</p><h2 className="h2">A driver you can trust</h2></div></div>
          <ul className="wd-grid wd-three">
            {reasons.map(([Icon, name, text]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">How it works</p><h2 className="h2">Book a car with a driver</h2></div></div>
          <div className="steps">
            <div className="step"><i>01</i><b>Tell us your trip</b><p>Send your dates, pick-up place and where you are going on WhatsApp.</p></div>
            <div className="step"><i>02</i><b>Get your quote</b><p>We suggest a car for your group and give you the full price.</p></div>
            <div className="step"><i>03</i><b>We confirm</b><p>We confirm the car and the driver for your dates.</p></div>
            <div className="step"><i>04</i><b>Enjoy the ride</b><p>Your driver picks you up on time, from home, hotel or airport.</p></div>
          </div>
        </div>
      </section>

      {cars.length > 0 && (
        <section className="section tight">
          <div className="wrap">
            <div className="sec-head">
              <div><p className="eyebrow">Our fleet</p><h2 className="h2">Cars you can book with a driver</h2></div>
              <Link href="/fleet" className="link">View all {cars.length} cars →</Link>
            </div>
            <div className="grid-pop">
              {cars.slice(0, 4).map((c) => <PopularCard key={c.slug} car={c} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section tight" id="faq">
        <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 32 }}>
          <div><p className="eyebrow">Good to know</p><h2 className="h2">Questions about hiring a driver</h2></div>
          <div className="faq">
            {faqs.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="wd-cta">
            <div>
              <h2 className="h2">Planning a trip?</h2>
              <p className="lead">Message us with your dates and where you are going, and we will send you a quote.</p>
            </div>
            <a href={wa} className="btn btn-primary btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Book with a driver <Arrow /></a>
          </div>
        </div>
      </section>
    </>
  );
}
