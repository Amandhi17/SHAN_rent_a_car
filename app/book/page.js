import Link from 'next/link';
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
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs"><Link href="/">Home</Link> / Book a car</div>
          <h1>Book a car</h1>
          <p className="lead">Choose a car and your dates — the price updates as you go. No payment is taken online.</p>
        </div>
      </div>
      <div className="wrap">
        <BookingForm cars={cars} initial={{ car, from: sp.from, to: sp.to, loc: sp.loc }} />
      </div>
    </>
  );
}
