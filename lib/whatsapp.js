import { site } from './site';
import { formatLKR } from './pricing';

export function waLink(text) {
  return `https://wa.me/${site.phoneIntl}?text=${encodeURIComponent(text)}`;
}

const nice = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export function bookingMessage(b) {
  return [
    `*New booking request – ${site.fullName}*`,
    '',
    `Ref: ${b.id}`,
    `Car: ${b.carName}`,
    `Pick-up: ${nice(b.from)}`,
    `Return: ${nice(b.to)} (${b.days} ${b.days === 1 ? 'day' : 'days'})`,
    b.location ? `Location: ${b.location}` : null,
    `Total: ${formatLKR(b.total)}`,
    '',
    `Name: ${b.name}`,
    `Phone: ${b.phone}`,
    b.email ? `Email: ${b.email}` : null,
    b.notes ? `Notes: ${b.notes}` : null,
    '',
    'Please confirm availability. Thank you!',
  ].filter((l) => l !== null).join('\n');
}

export function enquiryMessage(f) {
  return [`*Message from the website – ${site.fullName}*`, '', `Name: ${f.name}`, `Phone: ${f.phone}`, '', f.message].join('\n');
}

// Open WhatsApp in a new tab; fall back to the same tab if pop-ups are blocked.
export function openWhatsApp(text) {
  const url = waLink(text);
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else window.location.href = url;
  return url;
}
