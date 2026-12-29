import Link from 'next/link';
import Image from 'next/image';
import { site } from '@/lib/site';
import { getCars } from '@/lib/carsRepo';
import { waTo } from '@/lib/phone';
import { Logo } from './Header';
import { WhatsApp, Home, Car, User, Mail, Pin, Phone, Clock, Shield, Zap, Plane, Key, Calendar } from './Icons';

const Question = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="9" /><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.8" /><path d="M12 17h.01" />
  </svg>
);
const Facebook = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5H16l.4-3H13.5V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4A20 20 0 0 0 14.3 4.3c-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21z" /></svg>);
const Instagram = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.9" /><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" /></svg>);
const TikTok = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.3 3c.3 2.3 1.7 3.8 4.1 4v3.1a7.3 7.3 0 0 1-4-1.2v6.4a5.9 5.9 0 1 1-5.1-5.8v3.2a2.7 2.7 0 1 0 1.9 2.6V3z" /></svg>);

const quick = [
  ['/', 'Home', Home],
  ['/fleet', 'Our Cars', Car],
  ['/self-drive', 'Self-Drive', Key],
  ['/with-driver', 'With Driver', User],
  ['/airport-transfer', 'Airport Transfer', Plane],
  ['/monthly-car-rental', 'Monthly Rental', Calendar],
  ['/#faq', 'FAQ', Question],
  ['/contact', 'Contact', Mail],
];

export default async function Footer() {
  const cars = await getCars();
  const maps = site.mapUrl;
  const socials = [
    [site.social.facebook, 'Facebook', Facebook],
    [site.social.instagram, 'Instagram', Instagram],
    [site.social.tiktok, 'TikTok', TikTok],
    [waTo(site.whatsappIntl, 'Hello Shan Rent a Car'), 'WhatsApp', () => <WhatsApp size={20} />],
  ];

  return (
    <>
      <footer className="ft">
        {/* decorative top: car headlight */}
        <div className="ft-top" aria-hidden="true">
          <div className="ft-car"><Image src="/footer-car.jpg" alt="" fill sizes="(max-width: 700px) 90vw, 760px" /></div>
        </div>
        <div className="ft-line" aria-hidden="true" />

        <div className="wrap ft-grid">
          <div className="ft-brand">
            <Logo variant="full" />
            <p>Self-drive and with-driver car hire from Kurunegala. Clean cars, fair daily prices and quick replies on WhatsApp.</p>
            <ul className="ft-perks">
              <li><Car />Clean vehicles</li>
              <li><Shield />Fair prices</li>
              <li><Zap />Quick booking</li>
            </ul>
          </div>

          <div className="ft-col">
            <h4>Quick Links</h4>
            <ul className="ft-links">
              {quick.map(([href, label, Icon]) => (
                <li key={href}><Link href={href}><Icon />{label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="ft-col">
            <h4>Popular Cars</h4>
            <ul className="ft-links">
              {cars.slice(0, 5).map((c) => <li key={c.slug}><Link href={`/fleet/${c.slug}`}><Car />{c.name}</Link></li>)}
            </ul>
          </div>

          <div className="ft-col">
            <h4>Contact / Visit Us</h4>
            <ul className="ft-contact">
              <li><Pin /><a href={maps} target="_blank" rel="noreferrer">{site.address}</a></li>
              <li><Phone /><a href={`tel:+${site.phoneIntl}`} className="ft-tel num">{site.phone}</a></li>
              {site.whatsapp !== site.phone && <li><WhatsApp size={16} /><a href={`https://wa.me/${site.whatsappIntl}`} target="_blank" rel="noreferrer" className="num">{site.whatsapp} <small>(WhatsApp)</small></a></li>}
              <li><Mail /><a href={`mailto:${site.email}`}>{site.email}</a></li>
              {site.hours && <li><Clock /><span>{site.hours}</span></li>}
            </ul>
          </div>

          <div className="ft-col">
            <h4>Follow Us</h4>
            <div className="ft-social">
              {socials.map(([href, label, Icon]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}><Icon /></a>
              ))}
            </div>
          </div>
        </div>

        <div className="wrap ft-bottom">
          <span>© {new Date().getFullYear()} {site.fullName}. All rights reserved. · <Link href="/privacy">Privacy policy</Link></span>
          <span className="ft-credit">Designed &amp; developed by <b>SergeCore Team</b> · <a href="tel:+94715518537" className="ft-credit-tel">071 551 8537</a></span>
          <span>Prices in Sri Lankan Rupees (LKR)</span>
        </div>
      </footer>
      <a className="wa-float" href={`https://wa.me/${site.whatsappIntl}`} target="_blank" rel="noreferrer" aria-label="WhatsApp us"><WhatsApp size={28} /></a>
    </>
  );
}
