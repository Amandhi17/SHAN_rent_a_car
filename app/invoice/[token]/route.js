import { findByToken } from '@/lib/invoices';
import { invoicePdf } from '@/lib/invoicePdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// The customer's invoice link (sent on WhatsApp): opens the PDF. The token is long and random.
export async function GET(req, { params }) {
  const { token } = await params;
  const found = await findByToken(token);
  if (!found) return new Response('Invoice not found.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
  let logo = null;
  try {
    const r = await fetch(new URL('/logo/shan-logo-header.png', req.url), { cache: 'force-cache' });
    if (r.ok) logo = new Uint8Array(await r.arrayBuffer());
  } catch {}
  const bytes = await invoicePdf(found.booking, found.invoice, { logo });
  const download = new URL(req.url).searchParams.get('download') === '1';
  return new Response(bytes, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="Shan-Rent-a-Car-${found.invoice.no}.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
