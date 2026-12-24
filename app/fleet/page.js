import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Home, Chevron } from '@/components/Icons';
import FleetBrowser from '@/components/FleetBrowser';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { formatLKR } from '@/lib/pricing';
import { carListSchema, breadcrumbSchema, ogImage } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';

export const revalidate = 300; // cached for speed; refreshed when cars or bookings change (lib/refresh.js) and every 5 minutes

export async function generateMetadata() {
  const cars = await getCars().catch(() => []);
  const from = cars.length ? Math.min(...cars.map((c) => c.daily)) : 0;
  const names = [...new Set(cars.map((c) => c.name))].slice(0, 6).join(', ');
  return {
    title: 'Cars for Rent in Kurunegala – Daily Rates',
    description: `${cars.length} cars for rent in Kurunegala${from ? ` from ${formatLKR(from)}/day` : ''} — ${names.split(', ').slice(0, 3).join(', ')} and more. Self-drive or with a driver.`,
    alternates: { canonical: '/fleet' },
    openGraph: { title: 'Cars for Rent in Kurunegala – Daily Rates', url: '/fleet', images: [ogImage] },
  };
}

export default async function FleetPage() {
  const cars = await withAvailability(await getCars());
  return (
    <>
      <JsonLd data={[carListSchema(cars), breadcrumbSchema([['Home', '/'], ['Our cars', '/fleet']])]} />
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/footer-car.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> <Chevron className="ct-sep" /> <span>Our cars</span></div>
          <h1 className="ct-title"><b>Our Cars</b></h1>
          <p className="ct-lead bk-lead"><i aria-hidden="true" />All prices are per day and include a daily mileage limit. Extra kilometres are charged at each car&apos;s rate.</p>
        </div>
      </section>
      <div className="wrap">
        <Suspense fallback={<div style={{ padding: 40 }}>Loading cars…</div>}>
          <FleetBrowser cars={cars} />
        </Suspense>
      </div>
    </>
  );
}
