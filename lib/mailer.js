// Sends email through SMTP (e.g. Gmail with an App Password). Server-only.
// .env.local / Netlify:
//   SMTP_USER=amandhisiriwardena66@gmail.com
//   SMTP_PASS=xxxx xxxx xxxx xxxx      (Google Account → Security → App passwords)
//   optional: SMTP_HOST (default smtp.gmail.com), SMTP_PORT (465), SMTP_FROM, ADMIN_EMAIL
import { site } from './site';

export const adminEmail = () => process.env.ADMIN_EMAIL || site.resetEmail || site.email;
export const mailEnabled = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

// "amandhisiriwardena66@gmail.com" → "am****************66@gmail.com"
export function maskEmail(email) {
  const [user, domain] = String(email).split('@');
  if (!domain) return email;
  const keep = user.length <= 4 ? 1 : 2;
  return `${user.slice(0, keep)}${'*'.repeat(Math.max(3, user.length - keep * 2))}${user.length > 4 ? user.slice(-2) : ''}@${domain}`;
}

let transport;
async function getTransport() {
  if (transport) return transport;
  let nodemailer;
  try {
    nodemailer = (await import('nodemailer')).default;
  } catch {
    throw new Error('The email package is missing — run "npm install" and restart the site.');
  }
  const port = Number(process.env.SMTP_PORT) || 465;
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: String(process.env.SMTP_PASS).replace(/\s+/g, '') },
  });
  return transport;
}

export async function sendMail({ to, subject, text, html }) {
  const t = await getTransport();
  await t.sendMail({ from: process.env.SMTP_FROM || `"${site.fullName}" <${process.env.SMTP_USER}>`, to, subject, text, html });
}

// The reset-link email (dark, on-brand, works in Gmail / Outlook / phones)
export function resetLinkEmail(url) {
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#0b0b0c;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#0b0b0c;padding:28px 12px;"><tr><td align="center">
<table role="presentation" width="520" cellspacing="0" cellpadding="0" style="max-width:520px;width:100%;background:#111113;border:1px solid #27272a;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">
  <tr><td style="background:#050505;padding:22px 28px;border-bottom:3px solid #e11d2a;">
    <span style="font:italic 900 22px Arial,Helvetica,sans-serif;letter-spacing:1px;color:#e11d2a;">SHAN</span>
    <span style="font:italic 900 22px Arial,Helvetica,sans-serif;letter-spacing:1px;color:#e4e4e7;">RENT A CAR</span>
    <div style="font:700 10px Arial,Helvetica,sans-serif;letter-spacing:3px;color:#a1a1aa;margin-top:4px;">ADMIN PORTAL</div>
  </td></tr>
  <tr><td style="padding:30px 28px 6px;">
    <div style="font:700 22px Arial,Helvetica,sans-serif;color:#ffffff;">Reset your admin password</div>
    <p style="font:15px/1.6 Arial,Helvetica,sans-serif;color:#c4c4cc;margin:12px 0 24px;">We got a request to reset the password for the ${site.fullName} admin portal. Click the button below to choose a new password.</p>
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto;"><tr><td style="border-radius:10px;background:#e11d2a;">
      <a href="${url}" style="display:inline-block;padding:15px 34px;font:700 16px Arial,Helvetica,sans-serif;color:#ffffff;text-decoration:none;border-radius:10px;">Reset password</a>
    </td></tr></table>
    <p style="font:13px/1.6 Arial,Helvetica,sans-serif;color:#a1a1aa;margin:22px 0 0;text-align:center;">The link works once and expires in <b style="color:#ffffff;">30 minutes</b>.</p>
  </td></tr>
  <tr><td style="padding:18px 28px 6px;">
    <p style="font:12px/1.6 Arial,Helvetica,sans-serif;color:#71717a;margin:0;">Button not working? Copy this link into your browser:<br><a href="${url}" style="color:#ff6b74;word-break:break-all;">${url}</a></p>
  </td></tr>
  <tr><td style="padding:16px 28px 26px;">
    <div style="background:#1c1012;border:1px solid #4c1d22;border-left:3px solid #e11d2a;border-radius:8px;padding:12px 14px;font:13px/1.55 Arial,Helvetica,sans-serif;color:#d4d4d8;">
      Didn't ask for this? You can ignore this email — your password stays the same.
    </div>
  </td></tr>
  <tr><td style="background:#0b0b0c;padding:16px 28px;border-top:1px solid #27272a;font:12px/1.6 Arial,Helvetica,sans-serif;color:#71717a;">
    ${site.fullName} · ${site.phone}<br>${site.address}
  </td></tr>
</table></td></tr></table></body></html>`;
  const text = `Reset your ${site.fullName} admin password\n\nOpen this link to choose a new password (works once, expires in 30 minutes):\n${url}\n\nDidn't ask for this? Ignore this email — your password stays the same.`;
  return { subject: `Reset your ${site.fullName} admin password`, html, text };
}
