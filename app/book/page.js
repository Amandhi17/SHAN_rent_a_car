import Link from 'next/link';
import Image from 'next/image';
import { Home, Chevron } from '@/components/Icons';
import BookingForm from '@/components/BookingForm';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { ogImage } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Book a Car Online – Kurunegala',
  description: 'Book a self-drive or with-driver car in Kurunegala online. See the full price in LKR before you book and pay at pick-up — no online payment.',
  alternates: { canonical: '/book' },
  openGraph: { title: 'Book a Car Online – Kurunegala', url: '/book', images: [ogImage] },
};

export default async function BookPage({ searchParams }) {
  const sp = await searchParams;
  const cars = await withAvailability(await getCars());
  const car = sp.car && cars.some((c) => c.slug === sp.car) ? sp.car : undefined;
  return (
    <>
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/footer-car.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> <Chevron className="ct-sep" /> <span>Book a car</span></div>
          <h1 className="ct-title"><b>Book a Car</b></h1>
          <p className="ct-lead bk-lead"><i aria-hidden="true" />Choose a car and your dates — the price updates as you go. No payment is taken online.</p>
        </div>
      </section>
      <div className="wrap">
        <BookingForm cars={cars} initial={{ car, from: sp.from, to: sp.to, loc: sp.loc }} />
      </div>
    </>
  );
}
