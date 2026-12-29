import Link from 'next/link';
import { site } from '@/lib/site';
import { Home } from '@/components/Icons';

// /privacy: what we collect from customers and why (Sri Lanka Personal Data Protection Act).
export const metadata = {
  title: 'Privacy Policy',
  description: `How ${site.fullName} collects, uses and protects your personal information when you book a car.`,
  alternates: { canonical: '/privacy' },
};

const updated = '28 December 2026';

export default function PrivacyPage() {
  return (
    <>
      <section className="ct-head">
        <div className="wrap">
          <div className="crumbs ct-crumbs"><Link href="/"><Home /> Home</Link> / <span>Privacy policy</span></div>
          <h1 className="ct-title">Privacy <b>policy</b><i aria-hidden="true" /></h1>
          <p className="ct-lead">Last updated: {updated}</p>
        </div>
      </section>

      <section className="section tight">
        <div className="wrap legal">
          <p>{site.fullName} (&quot;we&quot;, &quot;us&quot;) rents cars in Kurunegala, Sri Lanka. This page explains what personal information we collect, why we collect it and how we look after it.</p>

          <h2>What we collect</h2>
          <ul>
            <li><b>When you book on this website:</b> your name, phone or WhatsApp number, your city or town and email address (if you give them), the car, your dates, your pick-up place and any notes you write.</li>
            <li><b>When you visit this website:</b> the pages you open, whether you tap a WhatsApp, call or booking button, your type of device, your approximate location (such as your city) and how you found us. This does not include your name, phone number or email address.</li>
            <li><b>When you collect a car:</b> the documents we need for the rental agreement, such as your driving licence and your NIC or passport.</li>
            <li><b>When you contact us:</b> the messages you send us by phone, WhatsApp, email or social media.</li>
          </ul>

          <h2>How we use it</h2>
          <ul>
            <li>To confirm and manage your booking and to contact you about it.</li>
            <li>To prepare your rental agreement, invoices and receipts.</li>
            <li>To see how many people visit this website and to improve it.</li>
            <li>To keep our business accounts and to meet our legal duties.</li>
          </ul>
          <p>We do not sell your information, and we do not use it for advertising.</p>

          <h2>Who can see it</h2>
          <p>Only our staff who handle bookings can see your details. Your booking is stored with trusted service providers that run this website and its database. We share your information with others only when the law requires it, for example with the police or an insurance company after an accident.</p>

          <h2>Cookies</h2>
          <p>We use Google Analytics to count visits. It sets cookies on your device and Google processes this information for us. We do not use it for advertising. You can block these cookies in your browser settings, and the website will still work.</p>
          <p>The contact page shows a Google Maps map, and Google may set its own cookies when it loads. Links to WhatsApp, Facebook, Instagram and TikTok take you to those services, which have their own privacy policies.</p>

          <h2>How long we keep it</h2>
          <p>We keep booking details for as long as we need them for the rental and for our business records, then delete them.</p>

          <h2>Your rights</h2>
          <p>You can ask us to show you the information we hold about you, to correct it, or to delete it when we no longer need it. Contact us using the details below.</p>

          <h2>Contact us</h2>
          <p>
            {site.fullName}, {site.address}<br />
            Phone / WhatsApp: <a href={`tel:+${site.phoneIntl}`}>{site.phone}</a><br />
            Email: <a href={`mailto:${site.email}`}>{site.email}</a>
          </p>
        </div>
      </section>
    </>
  );
}
