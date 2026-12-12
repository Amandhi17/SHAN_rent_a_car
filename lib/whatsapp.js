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

  // Only simple symbols (◆ •) are used: emojis can arrive as "?" in WhatsApp on some computers.
  const head = (t) => `◆ *${t}*`;
  const item = (t) => `• ${t}`;
  const lines = [
    `*${site.fullName.toUpperCase()}*`,
    '_New booking request_',
    `Booking ref: *${b.id}*`,
    LINE,
    '',
    head('VEHICLE INFORMATION'),
    item(`Vehicle: *${b.carName}*`),
    specs ? item(`Details: ${specs}`) : null,
    '',
    head('RENTAL PERIOD'),
    item(`Pick-up: ${nice(b.from)}`),
    item(`Return: ${nice(b.to)}`),
    item(`Duration: ${plural(days, 'day')}`),
    '',
    head('PRICE & MILEAGE SUMMARY'),
    daily ? item(`Daily rate: ${formatLKR(daily)} × ${plural(days, 'day')}`) : null,
    item(`Total: *${formatLKR(b.total)}*`),
    kmDay ? item(`Mileage: ${kmDay} km/day included (${(kmDay * days).toLocaleString('en-US')} km in total)`) : null,
    extraKm ? item(`Extra km: ${formatLKR(extraKm)} per km`) : null,
    '',
    head('CUSTOMER INFORMATION'),
    item(`Name: ${b.name}`),
    item(`Phone: ${b.phone}`),
    b.email ? item(`Email: ${b.email}`) : null,
    b.notes ? item(`Notes: ${b.notes}`) : null,
    '',
    head('BOOKING STATUS'),
    item('Pending confirmation'),
    item('Payment at pick-up'),
    LINE,
    `Please confirm that the ${b.carName} is available for these dates. Thank you!`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

// The WhatsApp message the owner sends the customer when a booking is confirmed.
// b = the booking (with any advance already paid), car = the booked car (optional).
export function confirmationMessage(b, car = null) {
  const days = Number(b.days) || 0;
  const total = Number(b.total) || 0;
  const advance = Math.min(total, Math.max(0, Number(b.advance) || 0));
  const kmDay = Number(car?.kmPerDay) || 0;
  const extraKm = Number(car?.extraKm) || 0;
  const specs = car ? [car.type, car.transmission, car.fuel, car.seats ? `${car.seats} seats` : ''].filter(Boolean).join(' · ') : '';
  const first = String(b.name || '').trim().split(/\s+/)[0] || 'there';
  const head = (t) => `◆ *${t}*`;
  const item = (t) => `• ${t}`;
  const maps = `https://maps.google.com/?q=${encodeURIComponent(site.mapQuery)}`;

  const lines = [
    `*${site.fullName.toUpperCase()}*`,
    '_Booking confirmed_ ✓',
    `Booking ref: *${b.id}*`,
    LINE,
    '',
    `Dear ${first},`,
    `Thank you for choosing ${site.fullName}. We are pleased to confirm your booking.`,
    '',
    head('VEHICLE INFORMATION'),
    item(`Vehicle: *${b.carName}*`),
    specs ? item(`Details: ${specs}`) : null,
    '',
    head('RENTAL PERIOD'),
    item(`Pick-up: ${nice(b.from)}`),
    item(`Return: ${nice(b.to)}`),
    item(`Duration: ${plural(days, 'day')}`),
    '',
    head('PAYMENT SUMMARY'),
    item(`Total: *${formatLKR(total)}*`),
    advance > 0 ? item(`Advance paid: ${formatLKR(advance)}`) : null,
    item(advance >= total && total > 0 ? 'Balance: Fully paid' : `Balance to pay at pick-up: *${formatLKR(total - advance)}*`),
    kmDay ? item(`Mileage: ${kmDay} km/day included${extraKm ? ` · Extra km ${formatLKR(extraKm)} per km` : ''}`) : null,
    '',
    head('PICK-UP LOCATION'),
    item(site.address),
    item(`Map: ${maps}`),
    '',
    head('PLEASE BRING'),
    item('Your NIC or passport'),
    item('A valid driving licence (for self-drive)'),
    LINE,
    `If you need to change anything, just reply to this message or call ${site.phone}.`,
    'We look forward to serving you!',
    '',
    `*${site.fullName}* · Kurunegala`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

// The WhatsApp message the owner sends the customer when the car comes back ("Mark returned").
// b = the booking, origin = the website address for the "book again" link (optional).
export function returnMessage(b, origin = '') {
  const days = Number(b.days) || 0;
  const first = String(b.name || '').trim().split(/\s+/)[0] || 'there';
  const head = (t) => `◆ *${t}*`;
  const item = (t) => `• ${t}`;
  const lines = [
    `*${site.fullName.toUpperCase()}*`,
    '_Vehicle returned_ ✓',
    `Booking ref: *${b.id}*`,
    LINE,
    '',
    `Dear ${first},`,
    `Thank you for returning the *${b.carName}*. We have received the vehicle and your rental is now complete.`,
    '',
    head('RENTAL SUMMARY'),
    item(`Vehicle: *${b.carName}*`),
    item(`Pick-up: ${nice(b.from)}`),
    item(`Return: ${nice(b.to)}`),
    item(`Duration: ${plural(days, 'day')}`),
    item(`Total rental: *${formatLKR(b.total)}*`),
    '',
    head('WE VALUE YOUR FEEDBACK'),
    item('How was your experience? Just reply to this message. Your feedback helps us serve you better.'),
    '',
    head('BOOK AGAIN'),
    origin ? item(`Browse our cars: ${origin}/fleet`) : null,
    item(`Call or WhatsApp: ${site.phone}`),
    LINE,
    `Thank you for choosing ${site.fullName}. We hope to see you again soon!`,
    '',
    `*${site.fullName}* · Kurunegala`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

// The WhatsApp message that goes with an invoice (advance or final). The PDF itself is sent
// as a file; pass pdfUrl only to put a link in the text instead.
export function invoiceMessage(b, inv, pdfUrl = '') {
  const first = String(b.name || '').trim().split(/\s+/)[0] || 'there';
  const head = (t) => `◆ *${t}*`;
  const item = (t) => `• ${t}`;
  const final = inv.type === 'final';
  const lines = [
    `*${site.fullName.toUpperCase()}*`,
    final ? '_Final invoice · Paid in full_ ✓' : '_Advance payment invoice_',
    `Invoice no: *${inv.no}*`,
    `Booking ref: ${b.id}`,
    LINE,
    '',
    `Dear ${first},`,
    final ? 'Thank you for your payment. Your rental is fully paid and your invoice is ready.' : 'Thank you for your advance payment. Your invoice is ready.',
    '',
    head('PAYMENT DETAILS'),
    item(`Rental: ${formatLKR(inv.rental)} (${plural(inv.days, 'day')} × ${formatLKR(inv.daily)})`),
    inv.extraKmAmount > 0 ? item(`Extra km: ${inv.extraKm} km × ${formatLKR(inv.extraKmRate)} = ${formatLKR(inv.extraKmAmount)}`) : null,
    inv.otherAmount > 0 ? item(`${inv.otherLabel || 'Other charges'}: ${formatLKR(inv.otherAmount)}`) : null,
    final && inv.grandTotal !== inv.rental ? item(`Total: ${formatLKR(inv.grandTotal)}`) : null,
    final && inv.previouslyPaid > 0 ? item(`Advance paid earlier: ${formatLKR(inv.previouslyPaid)}`) : null,
    item(`${final ? 'Amount received' : 'Advance received'}: *${formatLKR(inv.received)}*`),
    item(final ? 'Balance: Rs. 0 (paid in full)' : `Balance to pay at pick-up: *${formatLKR(inv.balance)}*`),
    item(`Payment method: ${inv.method || 'Cash'}`),
    '',
    head('BOOKING'),
    item(`Vehicle: ${b.carName}`),
    item(`${nice(b.from)} – ${nice(b.to)} (${plural(inv.days, 'day')})`),
    '',
    head('YOUR INVOICE'),
    pdfUrl || `Your invoice ${inv.no} is attached as a PDF.`,
    LINE,
    `*${site.fullName}* · ${site.phone}`,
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
