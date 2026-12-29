import Image from 'next/image';
import Link from 'next/link';
import PopularCard from '@/components/PopularCard';
import JsonLd from '@/components/JsonLd';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { site } from '@/lib/site';
import { waLink } from '@/lib/whatsapp';
import { breadcrumbSchema, faqSchema, serviceSchema, ogImage } from '@/lib/seo';
import { Home, WhatsApp, Phone, Calendar, Bag, Plane, Wheel, Arrow } from '@/components/Icons';

// /monthly-car-rental: weekly and monthly car rental in Kurunegala (listed on the Google Business Profile).
// Its own page so Google can show it for "monthly car rental Kurunegala" and "long term rent a car" searches.
export const revalidate = 300; // cached; refreshed when cars or bookings change (lib/refresh.js)

const title = 'Monthly Car Rental in Kurunegala';
const description = `Rent a car by the week or by the month in Kurunegala. Hatchbacks, hybrids, SUVs and mini vans for work, visits home or while your own car is off the road. Call or WhatsApp ${site.phone}.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: '/monthly-car-rental' },
  openGraph: { title: `${title} | ${site.fullName}`, description, url: '/monthly-car-rental', images: [ogImage] },
};

const quoteMessage = () =>
  `Hello ${site.fullName}, I'd like to rent a car *by the month*.\n\n` +
  '◆ Car I am interested in: \n◆ Start date: \n◆ How many months: \n◆ Roughly how far I will drive: \n\n' +
  'Could you please send me the price? Thank you.';

const uses = [
  [Bag, 'Work and projects', 'A car for a job posting, a project in the area, or staff who need to travel.'],
  [Plane, 'Visiting from abroad', 'Home for a few weeks? Keep a car for the whole visit instead of booking day by day.'],
  [Wheel, 'While your car is away', 'Keep moving while your own vehicle is being repaired or serviced.'],
];

const faqs = [
  ['Do you rent cars by the week or by the month?', 'Yes. Besides daily rentals, we rent cars by the week and by the month. Tell us the car, the start date and how long you need it.'],
  ['How much is a monthly car rental?', 'The price depends on the car, how long you rent it and how far you plan to drive. Message us on WhatsApp with these details and we will give you the full price before you book.'],
  ['Which cars can I rent by the month?', 'You can ask for any car in our fleet, from small hatchbacks to hybrids, SUVs and mini vans, subject to availability for your dates.'],
  ['What do I need for a long-term rental?', 'The same as any self-drive rental: your driving licence, your NIC or passport, and the security deposit for your vehicle.'],
];

export default async function MonthlyPage() {
  const cars = await withAvailability(await getCars().catch(() => []));
  const wa = waLink(quoteMessage());

  return (
    <>
      <JsonLd data={[
        serviceSchema({ path: '/monthly-car-rental', name: 'Monthly car rental in Kurunegala', serviceType: 'Long-term car rental', description }),
        faqSchema(faqs),
        breadcrumbSchema([['Home', '/'], ['Monthly car rental', '/monthly-car-rental']]),
      ]} />
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/lane.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> / <span>Monthly car rental</span></div>
          <h1 className="ct-title">Monthly <b>car rental</b> in Kurunegala<i aria-hidden="true" /></h1>
          <p className="ct-lead">Need a car for more than a few days? Rent one by the week or by the month and keep it for as long as you need.</p>
          <div className="hero-actions wd-actions">
            <a href={wa} className="btn btn-primary btn-lg" target="_blank" rel="noreferrer"><WhatsApp size={20} /> Get a monthly quote</a>
            <a href={`tel:+${site.phoneIntl}`} className="btn btn-outline btn-lg"><Phone /> {site.phone}</a>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">Long-term rental</p><h2 className="h2">Who rents by the month</h2></div></div>
          <ul className="wd-grid">
            {uses.map(([Icon, name, text]) => (
              <li key={name}><span className="drv-ic"><Icon /></span><h3>{name}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap">
          <div className="sec-head"><div><p className="eyebrow">How it works</p><h2 className="h2">Get your monthly price</h2></div></div>
          <div className="steps">
            <div className="step"><i>01</i><b>Choose a car</b><p>Look through our cars and pick the one that suits you.</p></div>
            <div className="step"><i>02</i><b>Tell us your plans</b><p>Send the start date, how many months and roughly how far you will drive.</p></div>
            <div className="step"><i>03</i><b>Get your quote</b><p>We send you the full price and the deposit for your car.</p></div>
            <div className="step"><i>04</i><b>Collect &amp; drive</b><p>Sign the agreement at pick-up and the car is yours for the month.</p></div>
          </div>
        </div>
      </section>

      {cars.length > 0 && (
        <section className="section tight">
          <div className="wrap">
            <div className="sec-head">
              <div><p className="eyebrow">Our fleet</p><h2 className="h2">Cars you can rent by the month</h2></div>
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
          <div><p className="eyebrow">Good to know</p><h2 className="h2">Monthly rental questions</h2></div>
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
              <h2 className="h2">Need a car for a month?</h2>
              <p className="lead">Message us with the car and your dates and we will send you the price. Only need it for a few days? See our <Link href="/self-drive" className="link">self-drive daily rates</Link>.</p>
            </div>
            <a href={wa} className="btn btn-primary btn-lg" target="_blank" rel="noreferrer"><Calendar /> Ask for a monthly price <Arrow /></a>
          </div>
        </div>
      </section>
    </>
  );
}
