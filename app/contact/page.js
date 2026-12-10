import Link from 'next/link';
import ContactForm from '@/components/ContactForm';
import { site } from '@/lib/site';
import { getCars } from '@/lib/carsRepo';
import { businessSchema, breadcrumbSchema, ogImage } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { Phone, Pin, Mail, Clock, WhatsApp, Arrow } from '@/components/Icons';

export const revalidate = 3600; // business details for Google, refreshed hourly

export const metadata = {
  title: 'Contact Us – Car Rental Kurunegala',
  description: `Call or WhatsApp ${site.phone}, or visit ${site.fullName} on the Kurunegala – Trincomalee Hwy, Kurunegala.${site.hours ? ` ${site.hours}.` : ''}`,
  alternates: { canonical: '/contact' },
  openGraph: { title: `Contact ${site.fullName}`, url: '/contact', images: [ogImage] },
};

export default async function ContactPage() {
  const cars = await getCars().catch(() => []);
  return (
    <>
      <JsonLd data={[businessSchema(cars), breadcrumbSchema([['Home', '/'], ['Contact', '/contact']])]} />
      <div className="page-head">
        <div className="wrap">
          <div className="crumbs"><Link href="/">Home</Link> / Contact</div>
          <h1>Talk to us</h1>
          <p className="lead">The quickest way to reach us is WhatsApp.</p>
        </div>
      </div>
      <div className="wrap contact">
        <div>
          <div className="info-row"><Phone /><div><span>Phone</span><a href={`tel:+${site.phoneIntl}`}><b>{site.phone}</b></a></div></div>
          <div className="info-row"><WhatsApp size={20} /><div><span>WhatsApp</span><a href={`https://wa.me/${site.phoneIntl}`} target="_blank" rel="noreferrer"><b>{site.phone}</b></a></div></div>
          <div className="info-row"><Mail /><div><span>Email</span><a href={`mailto:${site.email}`}><b>{site.email}</b></a></div></div>
          <div className="info-row"><Arrow /><div><span>Follow us</span><b><a href={site.social.facebook} target="_blank" rel="noreferrer">Facebook</a> · <a href={site.social.instagram} target="_blank" rel="noreferrer">Instagram</a> · <a href={site.social.tiktok} target="_blank" rel="noreferrer">TikTok</a></b></div></div>
          <div className="info-row"><Pin /><div><span>Office</span><b>{site.address}</b></div></div>
          {site.hours && <div className="info-row"><Clock /><div><span>Hours</span><b>{site.hours}</b></div></div>}
          <a className="btn btn-wa" style={{ marginTop: 20 }} href={`https://wa.me/${site.phoneIntl}`} target="_blank" rel="noreferrer"><WhatsApp size={20} /> Chat on WhatsApp</a>
          <div className="map">
            <iframe title="Map" loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&z=15&output=embed`} />
          </div>
        </div>
        <ContactForm />
      </div>
    </>
  );
}
