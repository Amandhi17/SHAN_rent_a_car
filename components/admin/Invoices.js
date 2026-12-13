'use client';
import { useState } from 'react';
import { formatLKR } from '@/lib/pricing';
import { waTo } from '@/lib/phone';
import { invoiceMessage } from '@/lib/whatsapp';
import { paidOf, balanceOf } from '@/lib/payments';
import { FileText, WhatsApp } from '../Icons';

export const pdfLink = (inv, download = false) => `${typeof window === 'undefined' ? '' : window.location.origin}/invoice/${inv.token}${download ? '?download=1' : ''}`;
export const invoiceWaLink = (b, inv) => waTo(b.phone, invoiceMessage(b, inv, pdfLink(inv)));

// Opens WhatsApp for an invoice in a tab that was opened on the click (so pop-up blockers allow it).
export function sendTo(tab, b, inv) {
  const url = invoiceWaLink(b, inv);
  if (tab) { tab.opener = null; tab.location.href = url; } else window.open(url, '_blank');
}

// The booking's invoices (in the booking details): send again / view, or make a new one.
export function InvoicesPanel({ b, onUpdated, onMsg }) {
  const [busy, setBusy] = useState('');
  const list = b.invoices || [];
  const paid = paidOf(b);
  const due = balanceOf(b);
  const lastAdv = [...list].reverse().find((i) => i.type === 'advance');
  const canAdvance = b.status !== 'cancelled' && paid > 0 && due > 0 && (!lastAdv || lastAdv.received !== paid);
  const canFinal = b.status !== 'cancelled' && paid > 0 && due === 0 && !list.some((i) => i.type === 'final');

  async function make(type) {
    const tab = window.open('', '_blank');
    setBusy(type);
    const res = await fetch('/api/admin/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, type }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy('');
    if (!res || !res.ok) { tab?.close(); return onMsg({ ok: '', err: data.error || 'Could not make the invoice.' }); }
    onUpdated(data.booking);
    sendTo(tab, data.booking, data.invoice);
    onMsg({ ok: `Invoice ${data.invoice.no} made for ${b.id}. WhatsApp opened — press Send.`, err: '' });
  }

  if (!list.length && !canAdvance && !canFinal) return null;
  return (
    <div className="pay-inv">
      <h4><FileText /> Invoices</h4>
      {list.length > 0 && (
        <ul>
          {list.map((i) => (
            <li key={i.token}>
              <span className={`pay-inv-type ${i.type}`}>{i.type === 'final' ? 'Final' : 'Advance'}</span>
              <b>{i.no}</b>
              <span className="adm-muted">{formatLKR(i.received)} received{i.balance ? ` · ${formatLKR(i.balance)} balance` : ''}</span>
              <span className="pay-inv-act">
                <a className="btn btn-sm btn-ghost" href={pdfLink(i)} target="_blank" rel="noreferrer">View PDF</a>
                <a className="btn btn-sm btn-wa" href={invoiceWaLink(b, i)} target="_blank" rel="noreferrer"><WhatsApp size={15} /> Send</a>
              </span>
            </li>
          ))}
        </ul>
      )}
      {(canAdvance || canFinal) && (
        <div className="pay-inv-new">
          {canAdvance && <button type="button" className="btn btn-sm btn-ghost" disabled={!!busy} onClick={() => make('advance')}><FileText /> {busy === 'advance' ? 'Making…' : 'Make advance invoice & send'}</button>}
          {canFinal && <button type="button" className="btn btn-sm btn-ghost" disabled={!!busy} onClick={() => make('final')}><FileText /> {busy === 'final' ? 'Making…' : 'Make final invoice & send'}</button>}
        </div>
      )}
    </div>
  );
}
