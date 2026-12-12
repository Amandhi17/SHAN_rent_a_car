import { site } from './site';
import { formatLKR } from './pricing';

export function waLink(text) {
  return `https://wa.me/${site.phoneIntl}?text=${encodeURIComponent(text)}`;
}

const nice = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const LINE = '━━━━━━━━━━━━━━━━━━';

// The WhatsApp message a customer sends to the owner for a new booking.
// b   = the booking (reference, dates, days, total and the customer's details)
// car = the chosen car (type, gearbox, fuel, seats, daily rate, mileage rules); optional
// Everything comes from these two objects; empty optional fields are left out.
export function bookingMessage(b, car = null) {
  const days = Number(b.days) || 0;
  const daily = Number(car?.daily) || (days ? Math.round(Number(b.total) / days) : 0);
  const kmDay = Number(car?.kmPerDay) || 0;
  const extraKm = Number(car?.extraKm) || 0;
  const specs = car ? [car.type, car.transmission, car.fuel, car.seats ? `${car.seats} seats` : ''].filter(Boolean).join(' · ') : '';

  const lines = [
    `*${site.fullName.toUpperCase()}*`,
    '_New booking request_',
    `Booking ref: *${b.id}*`,
    LINE,
    '',
    '🚗 *VEHICLE*',
    `*${b.carName}*`,
    specs || null,
    '',
    '📅 *RENTAL PERIOD*',
    `Pick-up: ${nice(b.from)}`,
    `Return: ${nice(b.to)}`,
    `Duration: ${plural(days, 'day')}`,
    '',
    '💰 *PRICE & MILEAGE*',
    daily ? `Daily rate: ${formatLKR(daily)} × ${plural(days, 'day')}` : null,
    `Total: *${formatLKR(b.total)}*`,
    kmDay ? `Mileage: ${kmDay} km/day included (${(kmDay * days).toLocaleString('en-US')} km in total)` : null,
    extraKm ? `Extra km: ${formatLKR(extraKm)} per km` : null,
    '',
    '👤 *CUSTOMER*',
    `Name: ${b.name}`,
    `Phone: ${b.phone}`,
    b.email ? `Email: ${b.email}` : null,
    b.notes ? `Notes: ${b.notes}` : null,
    '',
    '📌 *STATUS*',
    'Pending confirmation · Payment at pick-up',
    LINE,
    `Please confirm that the ${b.carName} is available for these dates. Thank you!`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

// Open WhatsApp in a new tab; fall back to the same tab if pop-ups are blocked.
export function openWhatsApp(text) {
  const url = waLink(text);
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else window.location.href = url;
  return url;
}
