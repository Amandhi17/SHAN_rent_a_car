import Link from 'next/link';
import { site } from '@/lib/site';
import { getCars } from '@/lib/carsRepo';
import { businessSchema, breadcrumbSchema, ogImage } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import Image from 'next/image';
import { Phone, Pin, Mail, Clock, WhatsApp, Car, Home, Chevron, Expand } from '@/components/Icons';

export const revalidate = 3600; // business details for Google, refreshed hourly

export const metadata = {
  title: 'Contact Us – Car Rental in Kurunegala',
  description: `${site.whatsapp === site.phone ? `Call or WhatsApp ${site.phone}` : `Call ${site.phone}, WhatsApp ${site.whatsapp}`}, or visit ${site.fullName} on Colombo Road, Wahera, Kurunegala.${site.hours ? ` ${site.hours}.` : ''}`,
  alternates: { canonical: '/contact' },
  openGraph: { title: `Contact ${site.fullName}`, url: '/contact', images: [ogImage] },
};

const mapsLink = site.mapUrl;

export default async function ContactPage() {
  const cars = await getCars().catch(() => []);
  const rows = [
    { icon: <Phone />, label: site.whatsapp === site.phone ? 'Call or WhatsApp' : 'Call us', value: site.phone, href: `tel:+${site.phoneIntl}`, big: true },
    site.whatsapp !== site.phone && { icon: <WhatsApp size={20} />, label: 'WhatsApp', value: site.whatsapp, href: `https://wa.me/${site.whatsappIntl}`, external: true, big: true },
    { icon: <Mail />, label: 'Email', value: site.email, href: `mailto:${site.email}` },
    { icon: <Pin />, label: 'Our office', value: site.address, href: mapsLink, external: true },
    site.hours && { icon: <Clock />, label: 'Opening hours', value: site.hours },
  ].filter(Boolean);

  return (
    <>
      <JsonLd data={[businessSchema(cars), breadcrumbSchema([['Home', '/'], ['Contact', '/contact']])]} />
      <section className="ct-head">
        <div className="ct-head-img" aria-hidden="true"><Image src="/footer-car.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 900px" priority /></div>
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> / <span>Contact</span></div>
          <h1 className="ct-title">Contact <b>{site.fullName}</b><i aria-hidden="true" /></h1>
          <p className="ct-lead">Have a question, need a quote, or want to book a car? We&apos;re here to help.</p>
        </div>
      </section>

      <div className="wrap ct-grid">
        <section className="ct-card ct-info">
          <h2>Contact information</h2>
          <ul>
            {rows.map((r) => {
              const inner = (
                <>
                  <span className="ct-ic">{r.icon}</span>
                  <span className="ct-txt"><small>{r.label}</small><b className={r.big ? 'big num' : ''}>{r.value}</b></span>
                  {r.href && <Chevron className="ct-go" />}
                </>
              );
              return (
                <li key={r.label}>
                  {r.href ? <a href={r.href} {...(r.external ? { target: '_blank', rel: 'noreferrer' } : {})}>{inner}</a> : <div>{inner}</div>}
                </li>
              );
            })}
          </ul>
          <div className="ct-social">
            <small>Follow us</small>
            <div>
              <a href={site.social.facebook} target="_blank" rel="noreferrer">Facebook</a>
              <a href={site.social.instagram} target="_blank" rel="noreferrer">Instagram</a>
              <a href={site.social.tiktok} target="_blank" rel="noreferrer">TikTok</a>
            </div>
          </div>
        </section>

        <section className="ct-card ct-mapcard">
          <div className="ct-map">
            <iframe title={`Map: ${site.fullName}`} loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&z=16&output=embed`} />
            <span className="ct-pin" aria-hidden="true"><Car /> <span><b>{site.fullName}</b>Kurunegala</span></span>
            <a className="ct-full" href={mapsLink} target="_blank" rel="noreferrer" aria-label="Open the map in Google Maps"><Expand /></a>
          </div>
          <div className="ct-actions">
            <a className="ct-btn solid" href={`https://wa.me/${site.whatsappIntl}`} target="_blank" rel="noreferrer"><WhatsApp size={18} /> Chat on WhatsApp</a>
            <a className="ct-btn" href={`tel:+${site.phoneIntl}`}><Phone /> Call now</a>
            <a className="ct-btn" href={mapsLink} target="_blank" rel="noreferrer"><Pin /> Open in Google Maps</a>
          </div>
        </section>
      </div>
    </>
  );
}
