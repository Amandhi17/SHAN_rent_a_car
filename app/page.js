import Image from 'next/image';
import Link from 'next/link';
import SearchBar from '@/components/SearchBar';
import PopularCard from '@/components/PopularCard';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { site } from '@/lib/site';
import GoogleReviews from '@/components/GoogleReviews';
import { waLink, driverEnquiryMessage } from '@/lib/whatsapp';
import { businessSchema, faqSchema, websiteSchema } from '@/lib/seo';
import { formatLKR } from '@/lib/pricing';
import JsonLd from '@/components/JsonLd';
import { Arrow, WhatsApp, Car, Wheel, Shield, Pin, Plane, Users, Bag, Calendar } from '@/components/Icons';

// Our services, each with its own page (home page, "Car rental in Kurunegala" section)
const services = [
  [Wheel, 'Self-drive car rental', 'Drive yourself, with the daily kilometres and price shown up front.', '/self-drive'],
  [Users, 'Car hire with driver', 'Any of our cars with a driver, for tours, trips and events.', '/with-driver'],
  [Plane, 'Airport transfers', 'Pick-up and drop-off at Katunayake airport, day or night.', '/airport-transfer'],
  [Calendar, 'Monthly car rental', 'Rent a car by the week or by the month.', '/monthly-car-rental'],
];

// Trips we do with a driver (home page, chauffeur section)
const driverServices = [
  [Plane, 'Airport transfers', 'Pick-up and drop at Katunayake airport'],
  [Car, 'Colombo transfers', 'Door-to-door trips to and from Colombo'],
  [Users, 'Family tours', 'Relaxed trips for the whole family'],
  [Pin, 'City tours', 'See Kurunegala and nearby places'],
  [Bag, 'Company tours', 'Staff trips, outings and business travel'],
  [Calendar, 'Weddings & events', 'A clean car and driver for your day'],
];

export const revalidate = 300; // cached for speed; refreshed when cars or bookings change (lib/refresh.js) and every 5 minutes
// business name first, so Google matches searches for the name as well as "rent a car Kurunegala"
// the description carries the lowest daily rate, so "affordable / cheap rent a car Kurunegala" searches see a real price
export async function generateMetadata() {
  const from = lowestRate(await getCars().catch(() => []));
  return {
    title: { absolute: `${site.fullName} Kurunegala | Self-Drive & With Driver` },
    description: `${site.fullName} in Kurunegala: rent a car${from ? ` from ${formatLKR(from)}/day` : ''}, self-drive or with a driver. Hatchbacks, hybrids, SUVs and mini vans. Airport pick-up. Open 24 hours.`,
    alternates: { canonical: '/' },
  };
}

const lowestRate = (cars) => Math.min(...cars.map((c) => Number(c.daily) || Infinity));
const highestRate = (cars) => Math.max(0, ...cars.map((c) => Number(c.daily) || 0));

const faqs = [
  ['Is a security deposit required?', 'Yes, a security deposit is required for self-drive rentals. The amount depends on the vehicle you choose. Instead of a cash deposit, you may leave your motorcycle with its ownership documents as security, subject to verification and approval. Contact us on WhatsApp and we will tell you the deposit for your vehicle.'],
  ['Can I rent a car without a driver?', 'Yes. Every car in our fleet is available for self-drive. Bring your driving licence, NIC or passport, and the deposit we agree when you book. If you would rather not drive, we can provide a driver with the same car.'],
  ['How much does it cost?', 'Each car has its own daily rate, shown on the Our Cars page, and your total is worked out from the dates you choose. Extra kilometres, a driver or other extras are added on top. Send a booking request or message us on WhatsApp for an exact quote.'],
  ['What are your opening hours?', 'We are open 24 hours a day, 7 days a week. Call or WhatsApp us at any time.'],
  ['Do you do airport pick-ups?', 'Yes. We pick up and drop off at Katunayake (Bandaranaike International) Airport. Share your flight number and arrival time when you book, and we will arrange the pick-up.'],
];

export default async function Home() {
  const cars = await withAvailability(await getCars());
  const featured = cars.slice(0, 8);

  return (
    <>
      <JsonLd data={[websiteSchema(), businessSchema(cars), faqSchema(faqs)]} />
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="hero-photo">
            <Image src="/hero-audi.jpg" alt="Red car at night: Shan Rent a Car, Kurunegala" fill priority quality={90} sizes="(max-width: 900px) 100vw, 860px" />
          </div>
        </div>

        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker"><i aria-hidden="true">///</i> {site.fullName} <span /></p>
            <h1>Rent a Car <em>in Kurunegala</em></h1>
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
            <div className="hero-actions" style={{ marginTop: 22 }}>
              <a href={waLink(driverEnquiryMessage())} className="btn btn-dark" target="_blank" rel="noreferrer"><WhatsApp size={18} /> Book with a driver</a>
              <Link href="/with-driver" className="btn btn-outline">Driver services <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section tight" id="kurunegala">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Rent a car in Kurunegala</p><h2 className="h2">Car rental in Kurunegala, made simple</h2></div></div>
          <p className="loc-text">{site.fullName} is on Colombo Road (A6) at Wahera, Kurunegala, and we are open 24 hours a day, 7 days a week. Choose from {cars.length} cars, from small hatchbacks to hybrids, SUVs and mini vans, at daily rates from {formatLKR(lowestRate(cars))} to {formatLKR(highestRate(cars))}. Every car shows its full daily price and the kilometres included before you book, and you pay when you pick it up.</p>
          <ul className="wd-grid loc-links">
            {services.map(([Icon, name, text, href]) => (
              <li key={href}><Link href={href}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p><span className="link">Learn more →</span></Link></li>
            ))}
          </ul>

          <div className="si-block" lang="si">
            <h2 className="h2">කුරුණෑගල කාර් කුලියට</h2>
            <p>{site.fullName} කුරුණෑගල, කොළඹ පාරේ (A6) පිහිටි වාහන කුලියට දෙන ආයතනයකි. ඔබටම පදවාගෙන යාමට (self-drive) හෝ රියදුරෙකු සමඟ, කාර්, හයිබ්‍රිඩ් කාර්, SUV සහ මිනි වෑන් දිනකට {formatLKR(lowestRate(cars))} සිට කුලියට ගත හැකිය.</p>
            <ul>
              <li>පැය 24 පුරා, සතියේ දින 7ම විවෘතයි</li>
              <li>දෛනික, සතිපතා සහ මාසික කුලී පදනම</li>
              <li>රියදුරෙකු සමඟ සංචාර, විවාහ උත්සව සහ කටුනායක ගුවන්තොටුපළට ගෙනයාම / රැගෙන ඒම</li>
              <li>එක් එක් වාහනයේ දෛනික මිල සහ ඇතුළත් කිලෝමීටර් ප්‍රමාණය වෙබ් අඩවියේම බලාගත හැකිය</li>
            </ul>
            <p>Self-drive සඳහා ඔබේ රියදුරු බලපත්‍රය සහ ජාතික හැඳුනුම්පත හෝ ගමන් බලපත්‍රය රැගෙන එන්න. ආරක්ෂක තැන්පතුවක් (security deposit) අවශ්‍ය වන අතර එහි මුදල වාහනය අනුව වෙනස් වේ. වෙන්කරවා ගැනීමට <a href={`tel:+${site.phoneIntl}`}>{site.phone}</a> අංකයට අමතන්න, නැතහොත් WhatsApp කරන්න.</p>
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
