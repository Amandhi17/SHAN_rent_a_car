import Link from 'next/link';
import Image from 'next/image';
import { Home, Chevron } from '@/components/Icons';
import BookingFormUrl from '@/components/BookingFormUrl';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { ogImage } from '@/lib/seo';

export const revalidate = 300; // cached for speed; refreshed when cars or bookings change (lib/refresh.js) and every 5 minutes

export const metadata = {
  title: 'Book a Car Online – Kurunegala',
  description: 'Book a self-drive or with-driver car in Kurunegala online. See the full price in LKR before you book and pay at pick-up — no online payment.',
  alternates: { canonical: '/book' },
  openGraph: { title: 'Book a Car Online – Kurunegala', url: '/book', images: [ogImage] },
};

export default async function BookPage() {
  const cars = await withAvailability(await getCars());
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
        <BookingFormUrl cars={cars} />
      </div>
    </>
  );
}
