// Builds the invoice PDF (A4) with pdf-lib. Server only.
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { site } from './site';
import { formatLKR } from './pricing';
import { qtyText } from './charges';

const C = {
  ink: rgb(0.07, 0.07, 0.08),
  text: rgb(0.2, 0.2, 0.23),
  muted: rgb(0.45, 0.45, 0.5),
  line: rgb(0.88, 0.88, 0.9),
  soft: rgb(0.965, 0.965, 0.972),
  red: rgb(0.882, 0.114, 0.165),
  green: rgb(0.086, 0.639, 0.29),
  amber: rgb(0.85, 0.47, 0.02),
  white: rgb(1, 1, 1),
};
const niceDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const shortDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const lkDay = (iso) => new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10);
// the standard PDF fonts can't draw every character: keep to plain text
const clean = (s) => String(s ?? '').replace(/[–—]/g, '-').replace(/[^\x20-\x7E -ÿ]/g, '');

export async function invoicePdf(b, inv, { logo } = {}) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${inv.type === 'final' ? 'Invoice' : 'Advance invoice'} ${inv.no} - ${site.fullName}`);
  pdf.setAuthor(site.fullName);
  pdf.setCreator(site.fullName);
  const page = pdf.addPage([595.28, 841.89]);
  const { width: W, height: H } = page.getSize();
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const M = 44;

  const text = (s, x, y, { size = 10, font = reg, color = C.text, align = 'left' } = {}) => {
    const t = clean(s);
    const w = font.widthOfTextAtSize(t, size);
    page.drawText(t, { x: align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, y, size, font, color });
    return w;
  };
  const wrap = (s, maxW, size, font = reg) => {
    const words = clean(s).split(/\s+/); const lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (font.widthOfTextAtSize(t, size) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  };

  const isFinal = inv.type === 'final';
  const title = isFinal ? 'INVOICE' : 'ADVANCE INVOICE';

  // ---- header band ----
  const bandH = 112;
  page.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: C.ink });
  page.drawRectangle({ x: 0, y: H - bandH - 4, width: W, height: 4, color: C.red });
  if (logo) {
    try {
      const img = await pdf.embedPng(logo);
      const lw = 190; const lh = (img.height / img.width) * lw;
      page.drawImage(img, { x: M - 6, y: H - bandH / 2 - lh / 2, width: lw, height: lh });
    } catch { text(site.fullName.toUpperCase(), M, H - 62, { size: 20, font: bold, color: C.white }); }
  } else text(site.fullName.toUpperCase(), M, H - 62, { size: 20, font: bold, color: C.white });
  text(title, W - M, H - 52, { size: 22, font: bold, color: C.white, align: 'right' });
  text(inv.no, W - M, H - 72, { size: 11, font: bold, color: rgb(0.85, 0.85, 0.88), align: 'right' });
  text(`Issued ${shortDate(lkDay(inv.date))}`, W - M, H - 88, { size: 9.5, color: rgb(0.65, 0.65, 0.7), align: 'right' });

  // ---- from / bill to / details ----
  let y = H - bandH - 40;
  const colW = (W - 2 * M - 30) / 3;
  const label = (s, x, yy) => text(s, x, yy, { size: 8, font: bold, color: C.muted });
  label('FROM', M, y);
  label('BILL TO', M + colW + 15, y);
  label('INVOICE DETAILS', M + 2 * (colW + 15), y);
  let yy = y - 16;
  let lowest = y;
  text(site.fullName, M, yy, { size: 11, font: bold, color: C.ink });
  yy -= 14;
  for (const l of wrap(site.address, colW, 9)) { text(l, M, yy, { size: 9 }); yy -= 12; }
  text(site.phone, M, yy, { size: 9 }); yy -= 12;
  text(site.email, M, yy, { size: 9 });
  lowest = Math.min(lowest, yy);

  const bx = M + colW + 15; yy = y - 16;
  text(b.name, bx, yy, { size: 11, font: bold, color: C.ink }); yy -= 14;
  text(b.phone, bx, yy, { size: 9 }); yy -= 12;
  if (b.city) { for (const l of wrap(b.city, colW, 9)) { text(l, bx, yy, { size: 9 }); yy -= 12; } }
  if (b.email) { for (const l of wrap(b.email, colW, 9)) { text(l, bx, yy, { size: 9 }); yy -= 12; } }
  lowest = Math.min(lowest, yy);

  const dx = M + 2 * (colW + 15); yy = y - 16;
  const row = (k, v) => { text(k, dx, yy, { size: 9, color: C.muted }); text(v, W - M, yy, { size: 9, font: bold, color: C.ink, align: 'right' }); yy -= 14; };
  row('Invoice no', inv.no);
  row('Date', shortDate(lkDay(inv.date)));
  row('Booking ref', b.id);
  row('Payment', inv.method || 'Cash');
  lowest = Math.min(lowest, yy);

  // ---- booking summary strip ----
  y = lowest - 34;
  const stripH = 46;
  page.drawRectangle({ x: M, y: y - stripH + 14, width: W - 2 * M, height: stripH, color: C.soft });
  const cells = [['VEHICLE', b.carName], ['PICK-UP', niceDate(b.from)], ['RETURN', niceDate(b.to)], ['DURATION', `${inv.days} day${inv.days === 1 ? '' : 's'}`]];
  const cw = (W - 2 * M) / cells.length;
  cells.forEach(([k, v], i) => {
    const x = M + 14 + i * cw;
    text(k, x, y, { size: 7.5, font: bold, color: C.muted });
    text(v, x, y - 15, { size: 10, font: bold, color: C.ink });
  });

  // ---- items table ----
  y -= stripH + 22;
  const cols = [M + 12, W - M - 230, W - M - 125, W - M - 12];
  page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 24, color: C.ink });
  text('DESCRIPTION', cols[0], y, { size: 8.5, font: bold, color: C.white });
  text('QTY', cols[1], y, { size: 8.5, font: bold, color: C.white, align: 'right' });
  text('RATE', cols[2], y, { size: 8.5, font: bold, color: C.white, align: 'right' });
  text('AMOUNT', cols[3], y, { size: 8.5, font: bold, color: C.white, align: 'right' });
  y -= 30;
  const items = [[`Car rental - ${b.carName}`, `${shortDate(b.from)} to ${shortDate(b.to)}`, `${inv.days} day${inv.days === 1 ? '' : 's'}`, formatLKR(inv.daily), formatLKR(inv.rental)]];
  if (Array.isArray(inv.items)) {
    for (const x of inv.items) {
      const unit = x.unit ? qtyText(x.qty, x.unit) : '1';
      const sub = x.note || (x.type === 'km' ? 'Over the included daily mileage' : '');
      items.push([x.label || 'Extra charge', sub, unit, formatLKR(x.unit ? x.rate : x.amount), formatLKR(x.amount)]);
    }
  }
  // invoices made before the charges list
  if (inv.extraKmAmount > 0) items.push(['Extra kilometres', 'Over the included daily mileage', `${inv.extraKm} km`, formatLKR(inv.extraKmRate), formatLKR(inv.extraKmAmount)]);
  if (inv.otherAmount > 0) items.push([inv.otherLabel || 'Other charges', '', '1', formatLKR(inv.otherAmount), formatLKR(inv.otherAmount)]);
  // keep long names and notes clear of the QTY column
  const fit = (s, size, font) => {
    let t = clean(s);
    const max = cols[1] - cols[0] - 60;
    while (t.length > 3 && font.widthOfTextAtSize(t, size) > max) t = t.slice(0, -2);
    return t === clean(s) ? t : t.trimEnd() + '...';
  };
  for (const [d, sub, q, r, a] of items) {
    text(fit(d, 10, bold), cols[0], y, { size: 10, font: bold, color: C.ink });
    if (sub) text(fit(sub, 8.5, reg), cols[0], y - 13, { size: 8.5, color: C.muted });
    text(q, cols[1], y, { size: 10, align: 'right' });
    text(r, cols[2], y, { size: 10, align: 'right' });
    text(a, cols[3], y, { size: 10, font: bold, color: C.ink, align: 'right' });
    y -= sub ? 30 : 24;
    page.drawLine({ start: { x: M, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.7, color: C.line });
  }

  // ---- totals ----
  y -= 12;
  const totalsTop = y;
  const tx = W - M - 230;
  const tline = (k, v, { strong = false, color = C.ink } = {}) => {
    text(k, tx, y, { size: strong ? 11 : 9.5, font: strong ? bold : reg, color: strong ? C.ink : C.text });
    text(v, W - M - 12, y, { size: strong ? 12 : 10, font: bold, color, align: 'right' });
    y -= strong ? 22 : 17;
  };
  if (isFinal) {
    tline('Subtotal', formatLKR(inv.grandTotal));
    if (inv.previouslyPaid > 0) tline('Advance paid earlier', `- ${formatLKR(inv.previouslyPaid)}`);
    tline('Amount received', formatLKR(inv.received));
  } else {
    tline(inv.grandTotal > inv.rental ? 'Total (with extras)' : 'Rental total', formatLKR(inv.grandTotal || inv.rental));
    tline('Advance received', formatLKR(inv.received), { color: C.green });
  }
  y -= 6;
  page.drawRectangle({ x: tx - 10, y: y - 10, width: W - M - tx + 10, height: 30, color: C.ink });
  text(isFinal ? 'BALANCE DUE' : 'BALANCE DUE AT PICK-UP', tx, y, { size: 9.5, font: bold, color: C.white });
  text(formatLKR(inv.balance), W - M - 12, y, { size: 13, font: bold, color: C.white, align: 'right' });

  // ---- paid stamp ----
  const stampColor = isFinal ? C.green : C.amber;
  const stamp = isFinal ? 'PAID IN FULL' : 'ADVANCE PAID';
  const sx = M + 60, sy = totalsTop - 50;
  const sw = bold.widthOfTextAtSize(stamp, 20) + 28;
  page.drawRectangle({ x: sx, y: sy, width: sw, height: 38, borderColor: stampColor, borderWidth: 2.5, color: undefined, rotate: degrees(-8), opacity: 0.9 });
  page.drawText(stamp, { x: sx + 14, y: sy + 11 - 2, size: 20, font: bold, color: stampColor, rotate: degrees(-8), opacity: 0.9 });

  // ---- notes ----
  y -= 64;
  text('NOTES', M, y, { size: 8, font: bold, color: C.muted }); y -= 15;
  const notes = isFinal
    ? ['Thank you for your payment. Your rental is fully paid.']
    : [`Please pay the balance of ${formatLKR(inv.balance)} at pick-up on ${niceDate(b.from)}.`, 'Please bring your NIC or passport and, for self-drive, a valid driving licence.'];
  for (const n of notes) for (const l of wrap(n, W - 2 * M, 9.5)) { text(l, M, y, { size: 9.5 }); y -= 13; }

  // ---- footer ----
  page.drawRectangle({ x: 0, y: 0, width: W, height: 70, color: C.soft });
  page.drawRectangle({ x: 0, y: 70, width: W, height: 2, color: C.red });
  text(`Thank you for choosing ${site.fullName}!`, W / 2, 46, { size: 11, font: bold, color: C.ink, align: 'center' });
  text(`${site.phone}  |  ${site.email}  |  Kurunegala, Sri Lanka`, W / 2, 30, { size: 8.5, color: C.muted, align: 'center' });
  text('This is a computer-generated invoice and is valid without a signature.', W / 2, 16, { size: 7.5, color: C.muted, align: 'center' });

  return pdf.save();
}
