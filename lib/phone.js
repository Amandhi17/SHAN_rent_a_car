// Phone numbers in international form without "+": 0716259621 / +94 71 625 9621 → 94716259621
// (safe to use in the browser and on the server)
export function normalizePhone(input) {
  let d = String(input || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('940')) d = '94' + d.slice(3);           // +94 0716... → +94 716...
  if (d.startsWith('0')) d = '94' + d.slice(1);             // local Sri Lankan number
  if (d.length === 9 && d.startsWith('7')) d = '94' + d;     // 716259621
  return d;
}

// WhatsApp link to a customer, with an optional message
export function waTo(phone, text = '') {
  return `https://wa.me/${normalizePhone(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
