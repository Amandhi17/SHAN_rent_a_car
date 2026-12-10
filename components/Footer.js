import Link from 'next/link';
import Image from 'next/image';
import { site } from '@/lib/site';
import { getCars } from '@/lib/carsRepo';
import { waTo } from '@/lib/phone';
import { Logo } from './Header';
import { WhatsApp, Home, Car, User, Mail, Calendar, Pin, Phone, Clock } from './Icons';

const Question = (p) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <circle cx="12" cy="12" r="9" /><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.8" /><path d="M12 17h.01" />
  </svg>
);
const Facebook = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5H16l.4-3H13.5V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4A20 20 0 0 0 14.3 4.3c-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21z" /></svg>);
const Instagram = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="3.9" /><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" /></svg>);
const TikTok = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.3 3c.3 2.3 1.7 3.8 4.1 4v3.1a7.3 7.3 0 0 1-4-1.2v6.4a5.9 5.9 0 1 1-5.1-5.8v3.2a2.7 2.7 0 1 0 1.9 2.6V3z" /></svg>);

// glowing red light trails (decoration)
function Trails({ className, d }) {
  const id = `ft-${className}`;
  return (
    <svg className={`ft-trails ${className}`} viewBox="0 0 1000 230" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff2232" stopOpacity={className === 'top' ? 1 : 0} />
          <stop offset=".55" stopColor="#ff2232" stopOpacity="1" />
          <stop offset="1" stopColor="#ff2232" stopOpacity={className === 'top' ? 0 : 1} />
        </linearGradient>
        <filter id={`${id}-b`} x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {d.map(([path, w, o]) => (
        <g key={path} opacity={o}>
          <path d={path} stroke={`url(#${id}-g)`} strokeWidth={w * 5} fill="none" filter={`url(#${id}-b)`} opacity=".55" vectorEffect="non-scaling-stroke" />
          <path d={path} stroke={`url(#${id}-g)`} strokeWidth={w} fill="none" vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  );
}
const TOP = [['M-20 205 C 240 160, 520 80, 900 -20', 2.4, 1], ['M-20 232 C 300 196, 620 120, 1020 10', 1.2, 0.5], ['M-20 120 C 170 84, 360 34, 600 -20', 1, 0.35]];
const BOTTOM = [['M120 240 C 420 190, 720 120, 1020 40', 2.4, 1], ['M-20 250 C 380 225, 700 175, 1020 120', 1.2, 0.45]];

const quick = [
  ['/', 'Home', Home],
  ['/fleet', 'Our Cars', Car],
  ['/#with-driver', 'With Driver', User],
  ['/#faq', 'FAQ', Question],
  ['/contact', 'Contact', Mail],
];

export default async function Footer() {
  const cars = await getCars();
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery)}`;
  const socials = [
    [site.social.facebook, 'Facebook', Facebook],
    [site.social.instagram, 'Instagram', Instagram],
    [site.social.tiktok, 'TikTok', TikTok],
    [waTo(site.phoneIntl, 'Hello Shan Rent a Car'), 'WhatsApp', () => <WhatsApp size={20} />],
  ];

  return (
    <>
      <footer className="ft">
        {/* decorative top: red light trails + car headlight */}
        <div className="ft-top" aria-hidden="true">
          <Trails className="top" d={TOP} />
          <div className="ft-car"><Image src="/footer-car.jpg" alt="" fill sizes="(max-width: 700px) 70vw, 520px" /></div>
        </div>
        <div className="ft-line" aria-hidden="true" />

        <div className="wrap ft-grid">
          <div className="ft-brand">
            <Logo variant="full" />
            <span className="ft-bar" />
            <p>Self-drive and with-driver car hire from Kurunegala. Clean cars, fair daily prices and quick replies on WhatsApp.</p>
          </div>

          <div className="ft-col">
            <h4>Quick links</h4>
            <ul className="ft-links">
              {quick.map(([href, label, Icon]) => (
                <li key={href}><Link href={href}><Icon />{label}</Link></li>
              ))}
              <li><Link href="/book" className="ft-book"><Calendar />Book a Car</Link></li>
            </ul>
          </div>

          <div className="ft-col">
            <h4>Popular cars</h4>
            <ul className="ft-links">
              {cars.slice(0, 5).map((c) => <li key={c.slug}><Link href={`/fleet/${c.slug}`}><Car />{c.name}</Link></li>)}
            </ul>
          </div>

          <div className="ft-col">
            <h4>Contact / Visit us</h4>
            <ul className="ft-contact">
              <li><Pin /><a href={maps} target="_blank" rel="noreferrer">{site.address}</a></li>
              <li><Phone /><a href={`tel:+${site.phoneIntl}`}>{site.phone}</a></li>
              <li><Mail /><a href={`mailto:${site.email}`}>{site.email}</a></li>
              {site.hours && <li><Clock /><span>{site.hours.replace(' · ', ': ')}</span></li>}
            </ul>
          </div>

          <div className="ft-col">
            <h4>Follow us</h4>
            <div className="ft-social">
              {socials.map(([href, label, Icon]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}><Icon /></a>
              ))}
            </div>
          </div>
        </div>

        <div className="wrap ft-bottom">
          <span>© {new Date().getFullYear()} {site.fullName}. All rights reserved.</span>
          <span className="ft-credit">Designed &amp; developed by <b>SergeCore Team</b> · <a href="tel:+94715518537" className="ft-credit-tel">071 551 8537</a></span>
          <span>Prices in Sri Lankan Rupees (LKR)</span>
        </div>
        <Trails className="bottom" d={BOTTOM} />
      </footer>
      <a className="wa-float" href={`https://wa.me/${site.phoneIntl}`} target="_blank" rel="noreferrer" aria-label="WhatsApp us"><WhatsApp size={28} /></a>
    </>
  );
}
