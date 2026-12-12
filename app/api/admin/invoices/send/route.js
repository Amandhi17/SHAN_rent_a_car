import { NextResponse } from 'next/server';
import { isLoggedIn } from '@/lib/auth';
import { list, update } from '@/lib/store';
import { invoicePdf } from '@/lib/invoicePdf';
import { invoiceMessage } from '@/lib/whatsapp';
import { sendPdfOnWhatsApp, waCloudEnabled } from '@/lib/waCloud';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST { id, token } → sends that invoice's PDF straight to the customer's WhatsApp.
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Your login has expired. Please log in again.' }, { status: 401 });
  if (!waCloudEnabled()) return NextResponse.json({ error: 'Direct WhatsApp sending is not set up yet.' }, { status: 501 });
  const { id, token } = await req.json().catch(() => ({}));
  const b = (await list('bookings')).find((x) => x.id === id);
  const inv = (b?.invoices || []).find((i) => i.token === token);
  if (!b || !inv) return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });

  let logo = null;
  try {
    const r = await fetch(new URL('/logo/shan-logo-header.png', req.url), { cache: 'force-cache' });
    if (r.ok) logo = new Uint8Array(await r.arrayBuffer());
  } catch {}
  const bytes = await invoicePdf(b, inv, { logo });
  const first = String(b.name || '').trim().split(/\s+/)[0] || 'Customer';
  try {
    const sent = await sendPdfOnWhatsApp({
      phone: b.phone,
      bytes,
      filename: `Shan-Rent-a-Car-${inv.no}.pdf`,
      caption: invoiceMessage(b, inv),
      name: first,
      invoiceNo: inv.no,
    });
    const at = new Date().toISOString();
    const invoices = b.invoices.map((i) => (i.token === token ? { ...i, sentAt: at, sentVia: sent.via } : i));
    const booking = await update('bookings', id, { invoices });
    return NextResponse.json({ ok: true, sentAt: at, via: sent.via, booking });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'WhatsApp could not send the PDF.' }, { status: 502 });
  }
}
