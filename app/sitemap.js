import { getCars } from '@/lib/carsRepo';
import { abs } from '@/lib/seo';

// /sitemap.xml — every public page and every car, for Google Search Console
export const revalidate = 3600; // refresh at most once an hour

export default async function sitemap() {
  const cars = await getCars().catch(() => []);
  const now = new Date();
  return [
    { url: abs('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: abs('/fleet'), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: abs('/self-drive'), lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: abs('/monthly-car-rental'), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: abs('/with-driver'), lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: abs('/airport-transfer'), lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: abs('/privacy'), lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: abs('/book'), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: abs('/contact'), lastModified: now, changeFrequency: 'yearly', priority: 0.6 },
    ...cars.map((c) => ({ url: abs(`/fleet/${c.slug}`), lastModified: now, changeFrequency: 'weekly', priority: 0.8, images: (c.images || []).slice(0, 3).map(abs) })),
  ];
}
