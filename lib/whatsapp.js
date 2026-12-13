import { site } from './site';
import { formatLKR } from './pricing';
import { chargeItems, extrasTotal, qtyText } from './charges';
import { paidOf } from './payments';

export function waLink(text) {
  return `https://wa.me/${site.whatsappIntl}?text=${encodeURIComponent(text)}`;
}

const nice = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const LINE = '━━━━━━━━━━━━━━━━━━';

// The WhatsApp message a customer sends to ask about hiring a car with a driver
// (the driver rate is agreed on WhatsApp). The customer fills in the blanks.
export function driverEnquiryMessage() {
  const head = (t) => `◆ *${t}*`;
  const item = (t) => `• ${t}`;
  return [
    `*${site.fullName.toUpperCase()}*`,
    '_Car with driver · Enquiry_',
    LINE,
    '',
    `Hello ${site.fullName},`,
    "I'd like to hire a car *with a driver*. Could you please share the driver rate and availability for my trip?",
    '',
    head('TRIP DETAILS'),
    item('Type of trip (e.g. airport transfer, family tour): '),
    item('Pick-up date & time: '),
    item('Return date: '),
    item('Pick-up location: '),
    item('Destination / route: '),
    item('Number of passengers: '),
    item('Preferred vehicle (if any): '),
    '',
    head('MY DETAILS'),
    item('Name: '),
    item('Phone: '),
    '',
    'Thank you, I look forward to your reply.',
  ].join('\n');
}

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
  const extras = chargeItems(b);
  const total = (Number(b.total) || 0) + extrasTotal(extras);
  const advance = Math.min(total, Math.max(0, paidOf(b)));
  const kmDay = Number(car?.kmPerDay) || 0;
  const extraKm = Number(car?.extraKm) || 0;
  const specs = car ? [car.type, car.transmission, car.fuel, car.seats ? `${car.seats} seats` : ''].filter(Boolean).join(' · ') : '';
  const first = String(b.name || '').trim().split(/\s+/)[0] || 'there';
  const head = (t) => `◆ *${t}*`;
  const item = (t) => `• ${t}`;
  const maps = site.mapUrl;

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
    extras.length ? item(`Rental: ${formatLKR(b.total)}`) : null,
    ...extras.map((x) => item(`${x.label}: ${formatLKR(x.amount)}`)),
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
    ...(chargeItems(b).length ? [item(`Rental: ${formatLKR(b.total)}`), ...chargeItems(b).map((x) => item(`${x.label}: ${formatLKR(x.amount)}`))] : []),
    item(`Total${chargeItems(b).length ? '' : ' rental'}: *${formatLKR((Number(b.total) || 0) + extrasTotal(chargeItems(b)))}*`),
    '',
    head('WE VALUE YOUR FEEDBACK'),
    item('How was your experience? Just reply to this message. Your feedback helps us serve you better.'),
    '',
    head('BOOK AGAIN'),
    origin ? item(`Browse our cars: ${origin}/fleet`) : null,
    item(`Call: ${site.phone} · WhatsApp: ${site.whatsapp}`),
    LINE,
    `Thank you for choosing ${site.fullName}. We hope to see you again soon!`,
    '',
    `*${site.fullName}* · Kurunegala`,
  ];
  return lines.filter((l) => l !== null).join('\n');
}

// The WhatsApp message that sends the customer an invoice (advance or final) with its PDF link.
export function invoiceMessage(b, inv, pdfUrl) {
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
    ...(inv.items || []).map((x) => item(`${x.label}: ${x.unit ? `${qtyText(x.qty, x.unit)} × ${formatLKR(x.rate)} = ` : ''}${formatLKR(x.amount)}`)),
    inv.extraKmAmount > 0 ? item(`Extra km: ${inv.extraKm} km × ${formatLKR(inv.extraKmRate)} = ${formatLKR(inv.extraKmAmount)}`) : null,
    inv.otherAmount > 0 ? item(`${inv.otherLabel || 'Other charges'}: ${formatLKR(inv.otherAmount)}`) : null,
    inv.grandTotal && inv.grandTotal !== inv.rental ? item(`Total: ${formatLKR(inv.grandTotal)}`) : null,
    final && inv.previouslyPaid > 0 ? item(`Advance paid earlier: ${formatLKR(inv.previouslyPaid)}`) : null,
    item(`${final ? 'Amount received' : 'Advance received'}: *${formatLKR(inv.received)}*`),
    item(final ? 'Balance: Rs. 0 (paid in full)' : `Balance to pay at pick-up: *${formatLKR(inv.balance)}*`),
    item(`Payment method: ${inv.method || 'Cash'}`),
    '',
    head('BOOKING'),
    item(`Vehicle: ${b.carName}`),
    item(`${nice(b.from)} – ${nice(b.to)} (${plural(inv.days, 'day')})`),
    '',
    ...(final ? [] : [head('PICK-UP LOCATION'), `${site.fullName}, Kurunegala`, site.mapUrl, '']),
    head('YOUR INVOICE (PDF)'),
    pdfUrl,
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
