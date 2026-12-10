import { Suspense } from 'react';
import Link from 'next/link';
import FleetBrowser from '@/components/FleetBrowser';
import { getCars } from '@/lib/carsRepo';
import { withAvailability } from '@/lib/availability';
import { formatLKR } from '@/lib/pricing';
import { carListSchema, breadcrumbSchema, ogImage } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';

export const dynamic = 'force-dynamic';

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
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs"><Link href="/">Home</Link> / Our cars</div>
          <h1>Our cars</h1>
          <p className="lead">All prices are per day and include a daily mileage limit. Extra kilometres are charged at each car's rate.</p>
        </div>
      </div>
      <div className="wrap">
        <Suspense fallback={<div style={{ padding: 40 }}>Loading cars…</div>}>
          <FleetBrowser cars={cars} />
        </Suspense>
      </div>
    </>
  );
}
