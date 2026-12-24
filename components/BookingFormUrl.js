'use client';
// The booking form, filled in from the page address (?car=…&from=…&to=…&loc=…).
// Reading the address here (in the browser) lets the page itself be cached for speed.
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import BookingForm from './BookingForm';

function FromUrl({ cars, carSlug, compact }) {
  const sp = useSearchParams();
  const q = (k) => sp.get(k) || undefined;
  const car = q('car') && cars.some((c) => c.slug === q('car')) ? q('car') : undefined;
  return <BookingForm cars={cars} carSlug={carSlug} compact={compact} initial={{ car, from: q('from'), to: q('to'), loc: q('loc') }} />;
}

export default function BookingFormUrl(props) {
  return (
    <Suspense fallback={<BookingForm {...props} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}
