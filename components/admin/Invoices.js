'use client';
import { useState } from 'react';
import { formatLKR } from '@/lib/pricing';
import { waTo } from '@/lib/phone';
import { invoiceMessage } from '@/lib/whatsapp';
import { FileText, WhatsApp, X, Check } from '../Icons';

const METHODS = ['Cash', 'Bank transfer', 'Card'];
export const pdfLink = (inv, download = false) => `${typeof window === 'undefined' ? '' : window.location.origin}/invoice/${inv.token}${download ? '?download=1' : ''}`;
export const invoiceWaLink = (b, inv) => waTo(b.phone, invoiceMessage(b, inv, pdfLink(inv)));
const lastOf = (b, type) => [...(b.invoices || [])].reverse().find((i) => i.type === type) || null;
const advanceOf = (b) => Math.min(Number(b.total) || 0, Math.max(0, Number(b.advance) || 0));

// The "Invoice" column: an Advance and a Final button, with a tick once that invoice exists.
export function InvoiceCell({ b, onOpen }) {
  if (b.status === 'cancelled') return <span className="adm-muted">—</span>;
  const adv = lastOf(b, 'advance');
  const fin = lastOf(b, 'final');
  const advReady = advanceOf(b) > 0 && !b.paidInFull;
  const finReady = b.status === 'confirmed' || b.status === 'completed';
  return (
    <div className="adm-inv">
      <button type="button" className={`adm-inv-btn${adv ? ' done' : ''}`} disabled={!adv && !advReady} title={adv || advReady ? '' : 'Record the advance first (open the booking)'} onClick={() => onOpen(b, 'advance')}>
        {adv ? <Check /> : <FileText />} Advance
      </button>
      <button type="button" className={`adm-inv-btn${fin ? ' done' : ''}`} disabled={!fin && !finReady} title={fin || finReady ? '' : 'Confirm the booking first'} onClick={() => onOpen(b, 'final')}>
        {fin ? <Check /> : <FileText />} Final
      </button>
    </div>
  );
}

// Create (or send again) an advance / final invoice, then send it on WhatsApp.
export function InvoiceModal({ b, type, car, onClose, onCreated }) {
  const existingFinal = type === 'final' ? lastOf(b, 'final') : null;
  const lastAdv = type === 'advance' ? lastOf(b, 'advance') : null;
  const existing = existingFinal || (lastAdv && lastAdv.received === advanceOf(b) ? lastAdv : null);
  const [made, setMade] = useState(existing);
  const [method, setMethod] = useState('Cash');
  const [km, setKm] = useState('');
  const [otherLabel, setOtherLabel] = useState('');
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const rental = Number(b.total) || 0;
  const advance = advanceOf(b);
  const rate = Number(car?.extraKm) || 0;
  const kmAmt = Math.max(0, Math.round(Number(km) || 0)) * rate;
  const otherAmt = Math.max(0, Math.round(Number(other) || 0));
  const grand = rental + kmAmt + otherAmt;

  async function create() {
    const wa = window.open('', '_blank'); // opened on the click so pop-up blockers allow it
    setBusy(true);
    setErr('');
    const res = await fetch('/api/admin/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, type, method, extraKm: km, otherLabel, otherAmount: other }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      wa?.close();
      return setErr(data.error || 'Could not create the invoice.');
    }
    setMade(data.invoice);
    onCreated(data.booking);
    const url = invoiceWaLink(data.booking, data.invoice);
    if (wa) { wa.opener = null; wa.location.href = url; } else window.open(url, '_blank');
  }

  const title = type === 'final' ? 'Final invoice' : 'Advance invoice';
  return (
    <div className="adm-modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="adm-modal adm-inv-modal" role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="adm-inv-head">
          <span className="adm-inv-ic"><FileText /></span>
          <div><h2>{title}</h2><p className="adm-sub">{b.id} · {b.name} · {b.carName}</p></div>
        </div>

        {made ? (
          <div className="adm-inv-done">
            <p className="adm-inv-ok"><Check /><span>Invoice <b>{made.no}</b> {existing === made ? 'is ready' : 'created'}{existing === made ? '' : ' and WhatsApp opened — press Send'}.</span></p>
            <dl className="adm-inv-sum num">
              <div><dt>{made.type === 'final' ? 'Amount received' : 'Advance received'}</dt><dd>{formatLKR(made.received)}</dd></div>
              <div><dt>Balance</dt><dd>{made.balance ? formatLKR(made.balance) : 'Paid in full'}</dd></div>
            </dl>
            <div className="adm-inv-actions">
              <a className="btn btn-sm btn-wa" href={invoiceWaLink(b, made)} target="_blank" rel="noreferrer"><WhatsApp size={16} /> {existing === made ? 'Send on WhatsApp' : 'Send again'}</a>
              <a className="btn btn-sm btn-ghost" href={pdfLink(made)} target="_blank" rel="noreferrer"><FileText /> View PDF</a>
              <a className="btn btn-sm btn-ghost" href={pdfLink(made, true)}>Download</a>
            </div>
          </div>
        ) : (
          <>
            <dl className="adm-inv-sum num">
              <div><dt>Rental ({b.days} {b.days === 1 ? 'day' : 'days'} · {b.carName})</dt><dd>{formatLKR(rental)}</dd></div>
              {type === 'advance' && <div className="hl"><dt>Advance received</dt><dd>{formatLKR(advance)}</dd></div>}
              {type === 'advance' && <div><dt>Balance to pay at pick-up</dt><dd>{formatLKR(rental - advance)}</dd></div>}
            </dl>
            {type === 'final' && (
              <div className="adm-inv-form">
                <label className="lbl"><span>Extra km driven <span className="adm-muted">({formatLKR(rate)} / km)</span></span>
                  <input className="input" type="number" min="0" inputMode="numeric" placeholder="0" value={km} onChange={(e) => setKm(e.target.value)} />
                </label>
                <div className="adm-inv-two">
                  <label className="lbl"><span>Other charge <span className="adm-muted">(optional)</span></span>
                    <input className="input" placeholder="e.g. Fuel top-up" maxLength={60} value={otherLabel} onChange={(e) => setOtherLabel(e.target.value)} />
                  </label>
                  <label className="lbl"><span>Amount (LKR)</span>
                    <input className="input" type="number" min="0" inputMode="numeric" placeholder="0" value={other} onChange={(e) => setOther(e.target.value)} />
                  </label>
                </div>
                <dl className="adm-inv-sum num">
                  {kmAmt > 0 && <div><dt>Extra km</dt><dd>{formatLKR(kmAmt)}</dd></div>}
                  {otherAmt > 0 && <div><dt>{otherLabel || 'Other charge'}</dt><dd>{formatLKR(otherAmt)}</dd></div>}
                  <div><dt>Total</dt><dd>{formatLKR(grand)}</dd></div>
                  {advance > 0 && <div><dt>Advance paid earlier</dt><dd>− {formatLKR(advance)}</dd></div>}
                  <div className="hl"><dt>Amount received now</dt><dd>{formatLKR(grand - advance)}</dd></div>
                </dl>
              </div>
            )}
            <label className="lbl" style={{ marginTop: 12 }}>Payment method</label>
            <div className="adm-chips">
              {METHODS.map((m) => <button type="button" key={m} className={method === m ? 'on' : ''} onClick={() => setMethod(m)}>{m}</button>)}
            </div>
            {type === 'final' && <p className="adm-foot-note">This marks the booking as fully paid and sends a PDF invoice with a PAID IN FULL stamp.</p>}
            {err && <p className="err">{err}</p>}
            <div className="adm-modal-foot">
              <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn btn-wa" onClick={create} disabled={busy}><WhatsApp size={16} /> {busy ? 'Creating…' : 'Create invoice & send on WhatsApp'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
