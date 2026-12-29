import Image from 'next/image';
import Link from 'next/link';
import PopularCard from '@/components/PopularCard';
import JsonLd from '@/components/JsonLd';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { formatLKR } from '@/lib/pricing';
import { site } from '@/lib/site';
import { breadcrumbSchema, faqSchema, serviceSchema, ogImage } from '@/lib/seo';
import { Home, Phone, Car, Key, Wallet, Clock, Shield, Tag, Calendar, Arrow } from '@/components/Icons';

// /self-drive: self-drive car rental in Kurunegala.
// Its own page so Google can show it for "self drive rent a car Kurunegala" and similar searches.
export const revalidate = 300; // cached; refreshed when cars or bookings change (lib/refresh.js)

const title = 'Self Drive Rent a Car Kurunegala';
const description = `Self-drive car rental in Kurunegala: hatchbacks, hybrids, SUVs and mini vans with the daily price and kilometres shown up front. Open 24 hours. Call or WhatsApp ${site.phone}.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: '/self-drive' },
  openGraph: { title: `${title} | ${site.fullName}`, description, url: '/self-drive', images: [ogImage] },
};

const bring = [
  [Key, 'Driving licence', 'A valid driving licence for the vehicle you rent.'],
  [Shield, 'NIC or passport', 'Your national identity card or passport, for the rental agreement.'],
  [Wallet, 'Security deposit', 'The amount depends on the vehicle. We tell you the deposit when you book.'],
];

const reasons = [
  [Tag, 'Prices up front', 'Every car shows its daily rate, the kilometres included each day and the extra km charge.'],
  [Car, 'Cars for every trip', 'Small hatchbacks for town, hybrids that save fuel, SUVs and mini vans for families.'],
  [Clock, 'Open 24 hours', 'Pick up early or return late. Call or WhatsApp us at any time.'],
];

const faqs = [
  ['What do I need to rent a car without a driver?', 'Bring your driving licence, your NIC or passport, and the security deposit we agree when you book. You sign the rental agreement and pay when you pick up the car.'],
  ['How much is the security deposit?', 'The deposit depends on the vehicle you choose. Instead of a cash deposit, you may leave your motorcycle with its ownership documents as security, subject to verification and approval. Message us on WhatsApp and we will tell you the deposit for your car.'],
  ['How many kilometres can I drive?', 'Each car includes a set number of kilometres per day, shown on its page. If you drive more, the extra kilometres are charged at the rate shown for that car.'],
  ['Can I rent a car for one day?', 'Yes. Choose your pick-up and return dates on the booking page and you will see the total price before you send your request.'],
  ['Can I add a driver later?', `Yes. Every car can also be booked with a driver. See our car hire with driver page, or call ${site.phone}.`],
];

export default async function SelfDrivePage() {
  const all = await withAvailability(await getCars().catch(() => []));
  const cars = all.filter((c) => !c.driverOnly);
  const from = Math.min(...cars.map((c) => Number(c.daily) || Infinity));

  return (
    <>
      <JsonLd data={[
        serviceSchema({ path: '/self-drive', name: 'Self-drive car rental in Kurunegala', serviceType: 'Self-drive car rental', description }),
        faqSchema(faqs),
        breadcrumbSchema([['Home', '/'], ['Self-drive', '/self-drive']]),
      ]} />
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/hero-road.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> / <span>Self-drive</span></div>
          <h1 className="ct-title">Self drive <b>rent a car</b> in Kurunegala<i aria-hidden="true" /></h1>
          <p className="ct-lead">Drive yourself, at your own pace. Choose from {cars.length} cars{Number.isFinite(from) ? ` from ${formatLKR(from)} a day` : ''}, with the price and the kilometres included shown before you book.</p>
          <div className="hero-actions wd-actions">
            <Link href="/fleet" className="btn btn-primary btn-lg">See all cars <Arrow /></Link>
            <a href={`tel:+${site.phoneIntl}`} className="btn btn-outline btn-lg"><Phone /> {site.phone}</a>
          </div>
        </div>
      </section>

      {cars.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="sec-head">
              <div><p className="eyebrow">Self-drive cars</p><h2 className="h2">Cars you can drive yourself</h2></div>
              <Link href="/fleet" className="link">View all {cars.length} cars →</Link>
            </div>
            <div className="grid-pop">
              {cars.slice(0, 8).map((c) => <PopularCard key={c.slug} car={c} />)}
            </div>
          </div>
        </section>
      )}

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">What to bring</p><h2 className="h2">What you need to rent a car</h2></div></div>
          <ul className="wd-grid">
            {bring.map(([Icon, name, text]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Why book with us</p><h2 className="h2">Self-drive, without surprises</h2></div></div>
          <ul className="wd-grid">
            {reasons.map(([Icon, name, text]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">How it works</p><h2 className="h2">Rent a car in four steps</h2></div></div>
          <div className="steps">
            <div className="step"><i>01</i><b>Choose a car</b><p>Compare cars by type, seats and daily price.</p></div>
            <div className="step"><i>02</i><b>Pick your dates</b><p>See the total price for your trip before you send.</p></div>
            <div className="step"><i>03</i><b>We confirm</b><p>We call or WhatsApp you to confirm the booking and the deposit.</p></div>
            <div className="step"><i>04</i><b>Collect &amp; drive</b><p>Pay at pick-up, sign the agreement and you&apos;re on the road.</p></div>
          </div>
        </div>
      </section>

      <section className="section tight" id="faq">
        <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', gap: 32 }}>
          <div><p className="eyebrow">Good to know</p><h2 className="h2">Self-drive questions</h2></div>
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
              <h2 className="h2">Ready to drive?</h2>
              <p className="lead">Pick a car and your dates to see the full price. Rather not drive? Book any car <Link href="/with-driver" className="link">with a driver</Link>, or rent <Link href="/monthly-car-rental" className="link">by the month</Link>.</p>
            </div>
            <Link href="/book" className="btn btn-primary btn-lg"><Calendar /> Book a car <Arrow /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
