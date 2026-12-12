// Sending files straight to a customer's WhatsApp with the official WhatsApp Business
// Cloud API (Meta). Server only. Turned on by these environment variables (set them in
// Vercel → Settings → Environment Variables, never in the code):
//   WHATSAPP_TOKEN            permanent access token (System User token from Meta Business)
//   WHATSAPP_PHONE_NUMBER_ID  "Phone number ID" of the business number (from WhatsApp Manager)
//   WHATSAPP_INVOICE_TEMPLATE optional: name of an approved Utility template with a
//                             DOCUMENT header and a body with {{1}} = customer name and
//                             {{2}} = invoice number. Used when the customer hasn't
//                             messaged the business in the last 24 hours.
//   WHATSAPP_TEMPLATE_LANG    optional, template language code (default "en")
import { normalizePhone } from './phone';

const VERSION = process.env.WHATSAPP_API_VERSION || 'v23.0';
const BASE = process.env.WHATSAPP_API_BASE || 'https://graph.facebook.com';
const token = () => process.env.WHATSAPP_TOKEN || '';
const phoneId = () => process.env.WHATSAPP_PHONE_NUMBER_ID || '';

export const waCloudEnabled = () => Boolean(token() && phoneId());

async function graph(path, init) {
  const res = await fetch(`${BASE}/${VERSION}/${path}`, { ...init, headers: { Authorization: `Bearer ${token()}`, ...(init.headers || {}) }, cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    const e = new Error(data.error?.error_data?.details || data.error?.message || `WhatsApp error ${res.status}`);
    e.code = data.error?.code;
    throw e;
  }
  return data;
}

async function uploadPdf(bytes, filename) {
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'application/pdf');
  form.append('file', new Blob([bytes], { type: 'application/pdf' }), filename);
  const { id } = await graph(`${phoneId()}/media`, { method: 'POST', body: form });
  return id;
}

const send = (body) => graph(`${phoneId()}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', ...body }) });

// Codes Meta returns when a free-form message can't go because the customer hasn't
// messaged the business in the last 24 hours.
const OUTSIDE_WINDOW = new Set([131047, 131026, 470]);

// Sends the PDF as a WhatsApp document. Returns { id, via: 'document' | 'template' }.
export async function sendPdfOnWhatsApp({ phone, bytes, filename, caption, name, invoiceNo }) {
  const to = normalizePhone(phone);
  if (!/^\d{10,15}$/.test(to)) throw new Error('The customer phone number is not valid.');
  const media = await uploadPdf(bytes, filename);
  try {
    const r = await send({ to, type: 'document', document: { id: media, filename, caption: caption.slice(0, 1000) } });
    return { id: r.messages?.[0]?.id || '', via: 'document' };
  } catch (e) {
    const tpl = process.env.WHATSAPP_INVOICE_TEMPLATE;
    if (!OUTSIDE_WINDOW.has(Number(e.code)) || !tpl) {
      if (OUTSIDE_WINDOW.has(Number(e.code))) e.message = 'This customer has not messaged your WhatsApp in the last 24 hours, so WhatsApp only allows an approved template. Add WHATSAPP_INVOICE_TEMPLATE, or send from your own WhatsApp below.';
      throw e;
    }
    const r = await send({
      to,
      type: 'template',
      template: {
        name: tpl,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
        components: [
          { type: 'header', parameters: [{ type: 'document', document: { id: media, filename } }] },
          { type: 'body', parameters: [{ type: 'text', text: name }, { type: 'text', text: invoiceNo }] },
        ],
      },
    });
    return { id: r.messages?.[0]?.id || '', via: 'template' };
  }
}
