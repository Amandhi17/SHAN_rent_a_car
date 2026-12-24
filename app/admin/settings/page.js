import { requireAdmin } from '@/lib/admin';
import { dbEnabled, getDb } from '@/lib/db';
import { site } from '@/lib/site';
import { waTo } from '@/lib/phone';
import { IDLE_MINUTES } from '@/lib/idle';
import { passwordInfo, recoveryInfo, phoneResetEnabled } from '@/lib/adminPassword';
import { mailEnabled, adminEmail } from '@/lib/mailer';
import { ChangePassword, RecoveryKey } from '@/components/admin/SecurityPanel';
import { PageHead, Card } from '@/components/admin/ui';
import CopyText from '@/components/admin/CopyText';
import ClearData from '@/components/admin/ClearData';
import { listAll } from '@/lib/store';
import { Cog, Phone, WhatsApp, Mail, Pin, Clock, Car, User, Lock } from '@/components/Icons';

export const metadata = { title: 'Settings' };

const LK = 330 * 60000; // Sri Lanka is UTC+5:30
const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

// "Open daily · 7:00 AM – 9:00 PM" → { open: 7, close: 21 } (hours as numbers)
function openingHours(text) {
  const m = [...text.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi)];
  if (m.length < 2) return null;
  const h = ([, hh, mm = '0', ap]) => (Number(hh) % 12) + (ap.toUpperCase() === 'PM' ? 12 : 0) + Number(mm) / 60;
  return { open: h(m[0]), close: h(m[1]) };
}

// how many bookings and expenses there are (for Clear test data)
async function dataCounts() {
  const [b, e] = await Promise.all([listAll('bookings').catch(() => []), listAll('expenses').catch(() => [])]);
  return { bookings: b.length, expenses: e.length };
}

// Is everything working? (only a yes/no is shown)
async function websiteOk() {
  if (!dbEnabled) return true;
  try {
    const db = await Promise.race([getDb(), timeout(6000)]);
    await Promise.race([db.command({ ping: 1 }), timeout(4000)]);
    return true;
  } catch {
    return false;
  }
}

export default async function SettingsPage() {
  await requireAdmin();
  const [ok, pwInfo, rkInfo] = await Promise.all([websiteOk(), passwordInfo(), recoveryInfo()]);

  // the recovery key is only needed when the simple phone-number reset is turned off and email isn't set up
  const showRecovery = !phoneResetEnabled() && !mailEnabled();
  const phones = (process.env.ADMIN_PHONES || site.adminPhone).split(',').map((p) => p.trim()).filter(Boolean);

  const now = new Date(Date.now() + LK);
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const hrs = openingHours(site.hours);
  const openNow = hrs ? hour >= hrs.open && hour < hrs.close : null;
  const fmtTime = (d) => new Date(d + LK).toLocaleString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  const maps = site.mapUrl;

  return (
    <>
      <PageHead title="Settings" sub="Your business details and admin account.">
        <span className="adm-checked"><i className={ok ? 'ok' : 'bad'} />{ok ? 'Everything is working' : 'Some features are offline — contact your developer'}</span>
      </PageHead>

      {/* Business profile */}
      <section className="adm-card adm-prof">
        <div className="adm-prof-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo/shan-logo-header.png" alt={site.fullName} />
        </div>
        <div className="adm-prof-main">
          <div className="adm-prof-name">
            <h2>{site.fullName}</h2>
            {openNow !== null && <span className={`adm-open ${openNow ? 'on' : ''}`}><i />{openNow ? 'Open now' : 'Closed now'}</span>}
          </div>
          <p>{site.tagline}</p>
          <ul className="adm-prof-meta">
            {site.hours && <li><Clock />{site.hours}</li>}
            <li><Pin />Kurunegala, Sri Lanka</li>
          </ul>
        </div>
        <div className="adm-prof-actions">
          <a className="adm-pbtn" href={`tel:+${site.phoneIntl}`}><Phone /><span>Call</span></a>
          <a className="adm-pbtn wa" href={waTo(site.whatsappIntl, 'Hello')} target="_blank" rel="noreferrer"><WhatsApp /><span>WhatsApp</span></a>
          <a className="adm-pbtn" href={`mailto:${site.email}`}><Mail /><span>Email</span></a>
          <a className="adm-pbtn" href={maps} target="_blank" rel="noreferrer"><Pin /><span>Map</span></a>
        </div>
      </section>

      <div className="adm-grid two">
        <div className="adm-stack">
          <Card title="Business details" icon={Cog}>
            <ul className="adm-kv adm-kv-copy">
              <li><span>Name</span><b>{site.fullName}</b></li>
              <li><span>{site.whatsapp === site.phone ? 'Phone / WhatsApp' : 'Phone'}</span><b>{site.phone}<CopyText text={site.phone} label="Copy phone" /></b></li>
              {site.whatsapp !== site.phone && <li><span>WhatsApp</span><b>{site.whatsapp}<CopyText text={site.whatsapp} label="Copy WhatsApp number" /></b></li>}
              <li><span>Email</span><b>{site.email}<CopyText text={site.email} label="Copy email" /></b></li>
              <li><span>Address</span><b>{site.address}<CopyText text={site.address} label="Copy address" /></b></li>
              {site.hours && <li><span>Opening hours</span><b>{site.hours}</b></li>}
              <li>
                <span>Social media</span>
                <b className="adm-socials">
                  <a href={site.social.facebook} target="_blank" rel="noreferrer">Facebook</a>
                  <a href={site.social.instagram} target="_blank" rel="noreferrer">Instagram</a>
                  <a href={site.social.tiktok} target="_blank" rel="noreferrer">TikTok</a>
                </b>
              </li>
            </ul>
            <p className="adm-foot-note">These details are shown on the website. To change them, please contact your website developer.</p>
          </Card>

          <Card title="Rental settings" icon={Car}>
            <ul className="adm-kv">
              <li><span>Booking price</span><b>Daily price × days</b></li>
              <li><span>Each car has</span><b>Price / day · Km / day · Extra km</b></li>
            </ul>
            <p className="adm-foot-note">Change car prices on the Pricing page.</p>
          </Card>
        </div>

        <div className="adm-stack">
          <Card title="Your account" icon={User}>
            <ul className="adm-kv">
              <li><span>Admin phone number</span><b className="adm-counts">{phones.map((p) => <em key={p}><Phone />{p}</em>)}</b></li>
              <li><span>Password</span><b><Lock className="adm-inline-ic" /> {pwInfo.changedAt ? `Changed ${fmtTime(Date.parse(pwInfo.changedAt))}` : 'Set'}</b></li>
              <li><span>Password reset email</span><b>{adminEmail()}</b></li>
              <li><span>Auto logout</span><b>After {IDLE_MINUTES} minutes with no activity</b></li>
              <li><span>When the browser closes</span><b>Logged out</b></li>
            </ul>
          </Card>

          <ChangePassword changedAt={pwInfo.changedAt} />
          {showRecovery && <RecoveryKey recovery={rkInfo} />}
        </div>
      </div>
      <ClearData counts={await dataCounts()} />
    </>
  );
}
