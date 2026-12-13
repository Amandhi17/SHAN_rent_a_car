'use client';
// Branded PDF reports for the admin pages (Vehicles, Bookings, Customers).
// jsPDF + AutoTable (MIT) are served from /public/vendor and only loaded when
// someone clicks "Export → PDF", so the admin pages stay fast.
import { site } from '@/lib/site';

const RED = [225, 29, 42];
const DARK = [11, 11, 12];
const INK = [24, 24, 27];
const MUTED = [113, 113, 122];

let libPromise;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(s);
  });
}
function loadLib() {
  libPromise ||= (async () => {
    if (!window.jspdf?.jsPDF) await loadScript('/vendor/jspdf.umd.min.js');
    if (!window.jspdf.jsPDF.API.autoTable) await loadScript('/vendor/jspdf.plugin.autotable.min.js');
    return window.jspdf.jsPDF;
  })().catch((e) => {
    libPromise = null;
    throw e;
  });
  return libPromise;
}

let logoPromise;
function loadLogo() {
  logoPromise ||= fetch('/logo/shan-logo.png')
    .then((r) => r.blob())
    .then((b) => new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(b);
    }))
    .catch(() => null);
  return logoPromise;
}

// Sri Lanka time, e.g. "10 Dec 2026, 2:30 PM"
const stamp = () => new Date().toLocaleString('en-GB', { timeZone: 'Asia/Colombo', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\b(am|pm)\b/, (m) => m.toUpperCase());

// The built-in PDF fonts can't draw some characters — swap them for plain ones.
const clean = (v) => String(v ?? '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/→/g, '->').replace(/…/g, '...').replace(/[^\x20-\x7E -ÿ]/g, '');

/**
 * exportPdf({
 *   title: 'Vehicle Report', filename: 'shan-vehicles-2026-12-10.pdf',
 *   subtitle: 'All categories · 10 vehicles',
 *   summary: [{ label: 'Total vehicles', value: '10' }, …],   // up to 4 boxes
 *   columns: [{ header: 'Vehicle', align: 'left', width: 40 }, …],
 *   rows: [['Suzuki Wagon R', …], …],
 *   status: { col: 6, colors: { Available: 'green', 'On rent': 'red' } },  // optional coloured column
 *   totals: ['', 'Total', …],   // optional last row in bold
 * })
 */
// sections: more tables after the main one: [{ title, columns, rows, totals }]
// signCol: column whose money is shown green (plus) or red (minus)
export async function exportPdf({ title, filename, subtitle = '', summary = [], columns, rows, status, totals, orientation = 'landscape', sections = [], signCol = -1, note = '' }) {
  const [JsPDF, logo] = await Promise.all([loadLib(), loadLogo()]);
  const doc = new JsPDF({ orientation, unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 14; // page margin
  const when = stamp();
  doc.setProperties({ title: `${site.fullName} - ${title}`, author: site.fullName, creator: `${site.fullName} admin` });

  // ---- header band (first page) ----
  doc.setFillColor(...DARK);
  doc.rect(0, 0, W, 34, 'F');
  // red slashes on the right, like the website
  doc.setFillColor(120, 10, 16);
  doc.lines([[10, 0], [-22, 34], [-10, 0]], W - 52, 0, [1, 1], 'F', true);
  doc.setFillColor(...RED);
  doc.lines([[5, 0], [-22, 34], [-5, 0]], W - 34, 0, [1, 1], 'F', true);
  doc.setFillColor(...RED);
  doc.rect(0, 34, W, 1.3, 'F');
  if (logo) doc.addImage(logo, 'PNG', M, 6.5, 66, 66 * (350 / 1260));
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text(clean(title), W - 62, 16, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(200, 200, 205);
  doc.text(clean(`Generated ${when}`), W - 62, 23, { align: 'right' });
  doc.text(clean(`${site.phone}  |  ${site.email}`), W - 62, 28, { align: 'right' });

  // ---- subtitle ----
  let y = 45;
  if (subtitle) {
    doc.setTextColor(...MUTED);
    doc.setFontSize(9.5);
    doc.text(clean(subtitle), M, y);
    y += 5;
  }

  // ---- summary boxes ----
  if (summary.length) {
    const gap = 5;
    const n = summary.length;
    const bw = (W - M * 2 - gap * (n - 1)) / n;
    summary.forEach((s, i) => {
      const x = M + i * (bw + gap);
      doc.setFillColor(246, 246, 247);
      doc.setDrawColor(232, 232, 235);
      doc.setLineWidth(0.2);
      doc.roundedRect(x, y, bw, 19, 2, 2, 'FD');
      doc.setFillColor(...RED);
      doc.rect(x, y + 3, 1.3, 13, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.text(clean(s.label).toUpperCase(), x + 5, y + 7);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(...INK);
      doc.text(clean(s.value), x + 5, y + 15);
    });
    y += 26;
  } else {
    y += 3;
  }

  // ---- table ----
  const COLORS = { green: [22, 163, 74], red: [220, 38, 38], amber: [217, 119, 6], grey: [113, 113, 122], blue: [37, 99, 235] };
  const body = rows.map((r) => r.map(clean));
  const table = (startY, columns, body, totals) => doc.autoTable({
    startY,
    head: [columns.map((c) => clean(c.header))],
    body,
    foot: totals ? [totals.map(clean)] : undefined,
    showFoot: 'lastPage',
    margin: { left: M, right: M, top: 22, bottom: 18 },
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.4, cellPadding: { top: 2.6, bottom: 2.6, left: 2.4, right: 2.4 }, textColor: INK, lineColor: [229, 229, 232], lineWidth: 0.15, valign: 'middle', overflow: 'linebreak' },
    headStyles: { fillColor: [17, 17, 19], textColor: 255, fontStyle: 'bold', fontSize: 8, lineColor: [17, 17, 19] },
    footStyles: { fillColor: [252, 236, 237], textColor: INK, fontStyle: 'bold', lineColor: [240, 200, 203] },
    alternateRowStyles: { fillColor: [249, 249, 250] },
    columnStyles: Object.fromEntries(columns.map((c, i) => [i, { halign: c.align || 'left', cellWidth: c.width || (c.nowrap ? 'wrap' : 'auto'), fontStyle: c.bold ? 'bold' : 'normal' }])),
    didParseCell(data) {
      if (data.section === 'head') data.cell.styles.halign = columns[data.column.index]?.align || 'left';
      if (data.section === 'foot') data.cell.styles.halign = columns[data.column.index]?.align || 'left';
      if (columns === mainCols && signCol >= 0 && data.section !== 'head' && data.column.index === signCol) {
        data.cell.styles.textColor = String(data.cell.raw).trim().startsWith('-') ? COLORS.red : COLORS.green;
        data.cell.styles.fontStyle = 'bold';
      }
      if (columns === mainCols && status && data.section === 'body' && data.column.index === status.col) {
        const c = COLORS[status.colors[data.cell.raw]];
        if (c) {
          data.cell.styles.textColor = c;
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawPage() {
      const page = doc.internal.getCurrentPageInfo().pageNumber;
      // slim header on the following pages
      if (page > 1) {
        doc.setFillColor(...DARK);
        doc.rect(0, 0, W, 13, 'F');
        doc.setFillColor(...RED);
        doc.rect(0, 13, W, 0.8, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.text(clean(site.fullName), M, 8.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(200, 200, 205);
        doc.text(clean(title), W - M, 8.5, { align: 'right' });
      }
      // footer
      doc.setDrawColor(...RED);
      doc.setLineWidth(0.4);
      doc.line(M, H - 12, W - M, H - 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(...MUTED);
      doc.text(clean(`${site.fullName}  |  ${site.address}`), M, H - 7);
      doc.text(`Page ${page} of {total}`, W - M, H - 7, { align: 'right' });
    },
  });
  const mainCols = columns;
  table(y, columns, body, totals);
  for (const sec of sections) {
    let sy = doc.lastAutoTable.finalY + 11;
    // start a short table on a new page instead of splitting it
    const need = 14 + (sec.rows.length + 1 + (sec.totals ? 1 : 0)) * 8.6;
    if (sy > H - 45 || (sy + need > H - 20 && need < H - 60)) { doc.addPage(); sy = 24; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text(clean(sec.title), M, sy);
    doc.setFillColor(...RED);
    doc.rect(M, sy + 1.8, 12, 0.8, 'F');
    table(sy + 5, sec.columns, sec.rows.map((r) => r.map(clean)), sec.totals);
  }

  if (!body.length) {
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text('No records match the current filters.', M, doc.lastAutoTable.finalY + 10);
  }
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  const endY = Math.min(doc.lastAutoTable.finalY + 8, H - 16);
  doc.text(clean(`${note ? note + '  |  ' : `${rows.length} record${rows.length === 1 ? '' : 's'}  |  `}Confidential - for ${site.fullName} use only`), M, endY, { maxWidth: W - M * 2 });

  doc.putTotalPages('{total}');
  doc.save(filename);
}
