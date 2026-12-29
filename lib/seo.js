// SEO helpers: the site address and schema.org data (JSON-LD) that Google reads.
// Server-safe (no secrets). Business details come from lib/site.js.
import { site } from './site';

// Full site address. On Netlify, URL is set automatically; SITE_URL can override it
// (e.g. when a custom domain like https://shanrentacar.lk is added).
export const siteUrl = () => String(process.env.SITE_URL || process.env.URL || 'http://localhost:3000').replace(/\/+$/, '');
// default share image (app/opengraph-image.png), used where a page has no picture of its own
export const ogImage = { url: '/opengraph-image.png', width: 1200, height: 630, alt: `${site.fullName} – car rental in Kurunegala` };

export const abs = (path = '/') => (/^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith('/') ? '' : '/'}${path}`);

const brandOf = (name) => String(name || '').split(' ')[0];
const hours = () => {
  if (/24\s*(hours|hrs|\/\s*7)/i.test(site.hours)) return { opens: '00:00', closes: '23:59' }; // open all day, every day
  const m = [...site.hours.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi)].map(([, h, mm = '00', ap]) => `${String((Number(h) % 12) + (ap.toUpperCase() === 'PM' ? 12 : 0)).padStart(2, '0')}:${mm}`);
  return m.length >= 2 ? { opens: m[0], closes: m[1] } : null; // no hours given → none in Google data
};

// The website itself (Google uses this for the site name shown above the link)
export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl()}/#website`,
    name: site.fullName,
    alternateName: [`${site.fullName} Kurunegala`, 'shanrentacar.lk'],
    url: `${siteUrl()}/`,
    publisher: { '@id': `${siteUrl()}/#business` },
  };
}

// The business (shows in Google with address, phone, hours, price range)
export function businessSchema(cars = []) {
  const prices = cars.map((c) => Number(c.daily) || 0).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoRental',
    '@id': `${siteUrl()}/#business`,
    name: site.fullName,
    description: `${site.tagline}. Self-drive and with-driver car hire in Kurunegala, airport transfers and island-wide tours.`,
    url: siteUrl(),
    logo: abs('/logo/shan-logo.png'),
    image: abs('/opengraph-image.png'),
    telephone: `+${site.phoneIntl}`,
    email: site.email,
    hasMap: site.mapUrl,
    geo: { '@type': 'GeoCoordinates', latitude: 7.4746791, longitude: 80.3546633 },
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Colombo Road, Wahera',
      addressLocality: 'Kurunegala',
      addressRegion: 'North Western Province',
      addressCountry: 'LK',
    },
    areaServed: ['Kurunegala', 'Colombo', 'Bandaranaike International Airport', 'Kandy', 'Sri Lanka'],
    ...(hours() ? { openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], ...hours() }] } : {}),
    ...(prices.length ? { priceRange: `Rs. ${Math.min(...prices).toLocaleString('en-LK')} – Rs. ${Math.max(...prices).toLocaleString('en-LK')} per day` } : {}),
    currenciesAccepted: 'LKR',
    paymentAccepted: 'Cash, Card',
    sameAs: Object.values(site.social),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Car rental services',
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Self-drive car rental', url: abs('/self-drive') } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Car rental with driver', url: abs('/with-driver') } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Airport transfer', url: abs('/airport-transfer') } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Monthly car rental', url: abs('/monthly-car-rental') } },
      ],
    },
  };
}

// One car (Google can show the price per day and if it is available)
export function carSchema(car) {
  return {
    '@context': 'https://schema.org',
    '@type': ['Product', 'Car'],
    '@id': `${abs(`/fleet/${car.slug}`)}#car`,
    name: `${car.name} for rent`,
    description: car.summary || `${car.name} ${car.type} for rent in Kurunegala.`,
    image: (car.images || []).slice(0, 5).map(abs),
    brand: { '@type': 'Brand', name: brandOf(car.name) },
    model: car.name.split(' ').slice(1).join(' ') || car.name,
    ...(car.year > 0 ? { vehicleModelDate: String(car.year) } : {}),
    bodyType: car.type,
    vehicleSeatingCapacity: car.seats,
    vehicleTransmission: car.transmission,
    fuelType: car.fuel,
    offers: {
      '@type': 'Offer',
      url: abs(`/fleet/${car.slug}`),
      price: car.daily,
      priceCurrency: 'LKR',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: car.daily, priceCurrency: 'LKR', unitText: 'DAY', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'DAY' } },
      // cars are rented by date, so the car itself is always offered (dates are checked when booking)
      availability: 'https://schema.org/InStock',
      businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
      seller: { '@type': 'AutoRental', '@id': `${siteUrl()}/#business`, name: site.fullName, url: siteUrl(), telephone: `+${site.phoneIntl}` },
    },
  };
}

// The list of cars on /fleet
export function carListSchema(cars) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Cars for rent at ${site.fullName}`,
    numberOfItems: cars.length,
    itemListElement: cars.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/fleet/${c.slug}`), name: c.name })),
  };
}

// Home › Our cars › Toyota Aqua
export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
  };
}

// Questions and answers (can show in Google as an FAQ)
export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

// One service we offer (self-drive, monthly rental …), linked to the business above
export function serviceSchema({ path, name, serviceType, description, areaServed = ['Kurunegala', 'Sri Lanka'] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${abs(path)}#service`,
    name,
    serviceType,
    description,
    url: abs(path),
    provider: { '@type': 'AutoRental', '@id': `${siteUrl()}/#business`, name: site.fullName, telephone: `+${site.phoneIntl}` },
    areaServed,
  };
}
