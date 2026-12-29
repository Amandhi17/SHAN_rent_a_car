import { Geist } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import './luxury.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HideOnLogin from '@/components/HideOnLogin';
import Analytics from '@/components/Analytics';
import { site } from '@/lib/site';
import { siteUrl, ogImage } from '@/lib/seo';

const sans = Geist({ subsets: ['latin'], variable: '--font-sans' });
// Poppins for headings (files in app/fonts, OFL licence)
const display = localFont({
  variable: '--font-display',
  display: 'swap',
  src: [
    { path: './fonts/poppins-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/poppins-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './fonts/poppins-latin-800-normal.woff2', weight: '800', style: 'normal' },
    { path: './fonts/poppins-latin-800-italic.woff2', weight: '800', style: 'italic' },
  ],
});

const description = 'Rent a car in Kurunegala — self-drive or with a driver. Hatchbacks, hybrids, SUVs and mini vans at clear daily rates in LKR. Airport pick-up. Book online.';

export const metadata = {
  // full site address for links and share images (Netlify sets URL automatically; SITE_URL overrides it)
  metadataBase: new URL(siteUrl()),
  title: { default: `Rent a Car in Kurunegala – Self-Drive | ${site.fullName}`, template: `%s | ${site.fullName}` },
  description,
  applicationName: site.fullName,
  keywords: ['rent a car Kurunegala', 'car rental Kurunegala', 'car hire Kurunegala', 'rent a car Sri Lanka', 'self drive car rental', 'car with driver Sri Lanka', 'van for hire Kurunegala', 'airport transfer Kurunegala', 'Shan Rent a Car'],
  authors: [{ name: site.fullName }],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: site.fullName, locale: 'en_LK', title: `Rent a Car in Kurunegala | ${site.fullName}`, description, url: '/', images: [ogImage] },
  twitter: { card: 'summary_large_image', title: `Rent a Car in Kurunegala | ${site.fullName}`, description, images: [ogImage.url] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  formatDetection: { telephone: false },
  // Google Search Console / Bing Webmaster ownership codes (set in Vercel → Environment Variables)
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } } : {}),
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <HideOnLogin><Header /></HideOnLogin>
        <main>{children}</main>
        <HideOnLogin><Footer /></HideOnLogin>
        <Analytics id={site.gaId} host={new URL(siteUrl()).host} />
      </body>
    </html>
  );
}
