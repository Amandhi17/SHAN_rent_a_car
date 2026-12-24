import Image from 'next/image';
import Link from 'next/link';
import JsonLd from '@/components/JsonLd';
import { site } from '@/lib/site';
import { waLink } from '@/lib/whatsapp';
import { breadcrumbSchema, faqSchema, ogImage, siteUrl, abs } from '@/lib/seo';
import { Home, WhatsApp, Phone, Plane, Clock, Bag, Users, Car, Calendar, Arrow } from '@/components/Icons';

// /airport-transfer: Kurunegala ⇄ Katunayake (Bandaranaike International) Airport with a driver.
// Its own page so Google can show it for "airport transfer Kurunegala", "Kurunegala to Katunayake taxi" and similar searches.
export const revalidate = 3600;

const title = 'Airport Transfer Kurunegala to Katunayake (BIA) – Pick-up & Drop';
const description = `Airport pick-up and drop-off between Kurunegala and Katunayake (Bandaranaike International) Airport, 24 hours a day. A clean car or van and a driver for your flight. Call or WhatsApp ${site.phone}.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: '/airport-transfer' },
  openGraph: { title: `${title} | ${site.fullName}`, description, url: '/airport-transfer', images: [ogImage] },
};

const quoteMessage = () =>
  `Hello ${site.fullName}, I'd like to book an *airport transfer*.\n\n` +
  '◆ Pick-up or drop-off: \n◆ Date and time: \n◆ Flight number: \n◆ Number of passengers and bags: \n\n' +
  'Could you please send me the price? Thank you.';

const trips = [
  [Plane, 'Airport pick-up', 'Landing at Katunayake? Your driver meets you at the airport and takes you to Kurunegala or anywhere on the way.'],
  [Car, 'Airport drop-off', 'We pick you up from your home or hotel in Kurunegala and get you to the airport in good time for your flight.'],
  [Calendar, 'Return trips', 'Book the drop-off and the pick-up together, for a holiday abroad or a family member coming home.'],
];

const reasons = [
  [Clock, 'Day or night', 'We are open 24 hours, so early morning and late night flights are no problem.'],
  [Users, 'The right size car', 'A car for one or two people, or a van for families and groups.'],
  [Bag, 'Room for your bags', 'Tell us how many bags you have and we will send a car with enough space.'],
];

const faqs = [
  ['Do you pick up from Katunayake airport at night?', 'Yes. We are open 24 hours a day, 7 days a week, so we can pick you up or drop you off for any flight, day or night.'],
  ['How much is an airport transfer from Kurunegala?', 'The price depends on the vehicle and on where we pick you up or drop you off. Send us your trip details on WhatsApp and we will give you the full price before you book.'],
  ['What details do you need to book?', 'Your name, phone number, pick-up place, date and time, your flight number, and how many passengers and bags there are.'],
  ['What if my flight is delayed?', 'Send us your flight number when you book and message us on WhatsApp if your arrival time changes, and we will plan the pick-up around it.'],
  ['Can you take us somewhere other than Kurunegala?', 'Yes. We can drop you anywhere in Sri Lanka, or take you on a tour straight from the airport. Tell us your plans when you book.'],
];

function serviceSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs('/airport-transfer')}#service`,
    name: 'Airport transfer Kurunegala – Katunayake (BIA)',
    serviceType: 'Airport transfer',
    description,
    url: abs('/airport-transfer'),
    provider: { '@type': 'AutoRental', '@id': `${siteUrl()}/#business`, name: site.fullName, telephone: `+${site.phoneIntl}` },
    areaServed: ['Kurunegala', 'Bandaranaike International Airport', 'Katunayake', 'Sri Lanka'],
    hoursAvailable: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' },
  };
}

export default function AirportPage() {
  const wa = waLink(quoteMessage());
  return (
    <>
      <JsonLd data={[serviceSchema(), faqSchema(faqs), breadcrumbSchema([['Home', '/'], ['Airport transfer', '/airport-transfer']])]} />
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/hero-road.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> / <span>Airport transfer</span></div>
          <h1 className="ct-title">Airport transfer <b>Kurunegala</b><i aria-hidden="true" /></h1>
          <p className="ct-lead">Pick-up and drop-off between Kurunegala and Katunayake (Bandaranaike International) Airport, with a clean car and a driver, at any time of the day or night.</p>
          <div className="hero-actions wd-actions">
            <a href={wa} className="btn btn-primary btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Get a quote on WhatsApp</a>
            <a href={`tel:+${site.phoneIntl}`} className="btn btn-outline btn-lg"><Phone /> {site.phone}</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Katunayake airport</p><h2 className="h2">To and from the airport</h2></div></div>
          <ul className="wd-grid">
            {trips.map(([Icon, name, text]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Why book with us</p><h2 className="h2">Stress-free airport travel</h2></div></div>
          <ul className="wd-grid">
            {reasons.map(([Icon, name, text]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">How it works</p><h2 className="h2">Book your airport transfer</h2></div></div>
          <div className="steps">
            <div className="step"><i>01</i><b>Send your flight</b><p>Message us your date, time, flight number and pick-up place.</p></div>
            <div className="step"><i>02</i><b>Get your price</b><p>We suggest a car for your group and bags and give you the full price.</p></div>
            <div className="step"><i>03</i><b>We confirm</b><p>We confirm the car and the driver for your trip.</p></div>
            <div className="step"><i>04</i><b>Travel</b><p>Your driver is there on time to pick you up.</p></div>
          </div>
        </div>
      </section>

      <section className="section tight" id="faq">
        <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 32 }}>
          <div><p className="eyebrow">Good to know</p><h2 className="h2">Airport transfer questions</h2></div>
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
              <h2 className="h2">Flying soon?</h2>
              <p className="lead">Send us your flight details and we will send you the price. Need a car for a longer trip? See our <Link href="/with-driver" className="link">driver services</Link>.</p>
            </div>
            <a href={wa} className="btn btn-primary btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Book airport transfer <Arrow /></a>
          </div>
        </div>
      </section>
    </>
  );
}
