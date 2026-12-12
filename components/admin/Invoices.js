'use client';
import { useEffect, useState } from 'react';
import { formatLKR } from '@/lib/pricing';
import { waTo } from '@/lib/phone';
import { invoiceMessage } from '@/lib/whatsapp';
import { FileText, WhatsApp, X, Check } from '../Icons';

const METHODS = ['Cash', 'Bank transfer', 'Card'];
export const pdfLink = (inv, download = false) => `${typeof window === 'undefined' ? '' : window.location.origin}/invoice/${inv.token}${download ? '?download=1' : ''}`;
export const pdfName = (inv) => `Shan-Rent-a-Car-${inv.no}.pdf`;
const isMobile = () => typeof navigator !== 'undefined' && (navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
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
export function InvoiceModal({ b, type, car, onClose, onCreated, waApi = false }) {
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
    setBusy(true);
    setErr('');
    const res = await fetch('/api/admin/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, type, method, extraKm: km, otherLabel, otherAmount: other }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setErr(data.error || 'Could not create the invoice.');
    setMade(data.invoice);
    onCreated(data.booking);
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
            <p className="adm-inv-ok"><Check /><span>Invoice <b>{made.no}</b> {existing === made ? 'is ready' : 'created'}. Now send the PDF to the customer.</span></p>
            <dl className="adm-inv-sum num">
              <div><dt>{made.type === 'final' ? 'Amount received' : 'Advance received'}</dt><dd>{formatLKR(made.received)}</dd></div>
              <div><dt>Balance</dt><dd>{made.balance ? formatLKR(made.balance) : 'Paid in full'}</dd></div>
            </dl>
            <SendPdf b={b} inv={made} waApi={waApi} onSent={(bk) => { setMade(bk.invoices.find((i) => i.token === made.token) || made); onCreated(bk); }} />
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
              <button className="btn btn-wa" onClick={create} disabled={busy}><WhatsApp size={16} /> {busy ? 'Creating…' : 'Create PDF invoice'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Sends the invoice PDF itself (not a link) on WhatsApp.
// Phone: the share sheet sends the PDF file straight into the customer's chat.
// Computer: a website can't attach a file to WhatsApp Web, so the PDF is downloaded and the
// customer's chat is opened with the message ready; the admin drops the PDF into the chat.
function SendPdf({ b, inv, waApi, onSent }) {
  const [file, setFile] = useState(null);
  const [step, setStep] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [other, setOther] = useState(!waApi);
  const text = invoiceMessage(b, inv);

  async function sendDirect() { // WhatsApp Business API: the PDF goes straight to the customer
    setBusy(true);
    setErr('');
    const res = await fetch('/api/admin/invoices/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, token: inv.token }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) { setOther(true); return setErr(data.error || 'WhatsApp could not send the PDF.'); }
    setStep('api');
    if (data.booking) onSent(data.booking);
  }

  useEffect(() => { // fetch the PDF now, so the share sheet can open straight from the click
    let live = true;
    fetch(pdfLink(inv))
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => live && blob && setFile(new File([blob], pdfName(inv), { type: 'application/pdf' })))
      .catch(() => {});
    return () => { live = false; };
  }, [inv]);

  const canShare = !!file && typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] });

  async function share() {
    setErr('');
    try {
      await navigator.share({ files: [file], title: `Invoice ${inv.no}`, text });
      setStep('shared');
    } catch (e) {
      if (e?.name !== 'AbortError') setErr('Could not open the share menu. Use "Download & open chat" instead.');
    }
  }

  function downloadAndOpen() {
    const a = document.createElement('a');
    const url = file ? URL.createObjectURL(file) : pdfLink(inv, true);
    a.href = url;
    a.download = pdfName(inv);
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (file) setTimeout(() => URL.revokeObjectURL(url), 30000);
    window.open(waTo(b.phone, text), '_blank', 'noopener');
    setStep('desktop');
  }

  const mobile = isMobile();
  const manual = (
    <div className="adm-inv-actions">
      {mobile && canShare ? (
        <button type="button" className={`btn btn-sm ${waApi ? 'btn-ghost' : 'btn-wa'}`} onClick={share}><WhatsApp size={16} /> {waApi ? 'Share from my WhatsApp' : 'Send PDF on WhatsApp'}</button>
      ) : (
        <button type="button" className={`btn btn-sm ${waApi ? 'btn-ghost' : 'btn-wa'}`} onClick={downloadAndOpen}><WhatsApp size={16} /> {waApi ? 'Send from my WhatsApp' : 'Send PDF on WhatsApp'}</button>
      )}
      {!mobile && canShare && <button type="button" className="btn btn-sm btn-ghost" onClick={share} title="For the WhatsApp app on this computer">Share PDF…</button>}
      {!waApi && <a className="btn btn-sm btn-ghost" href={pdfLink(inv)} target="_blank" rel="noreferrer"><FileText /> View PDF</a>}
    </div>
  );
  return (
    <>
      {waApi && (
        <div className="adm-inv-actions">
          <button type="button" className="btn btn-sm btn-wa" onClick={sendDirect} disabled={busy}><WhatsApp size={16} /> {busy ? 'Sending…' : inv.sentAt ? 'Send PDF again' : 'Send PDF on WhatsApp'}</button>
          <a className="btn btn-sm btn-ghost" href={pdfLink(inv)} target="_blank" rel="noreferrer"><FileText /> View PDF</a>
        </div>
      )}
      {step === 'api' && <p className="adm-inv-ok" style={{ marginTop: 12 }}><Check /><span>PDF sent to {b.name}&apos;s WhatsApp ({b.phone}).</span></p>}
      {waApi && inv.sentAt && step !== 'api' && <p className="adm-foot-note">Already sent on WhatsApp on {new Date(inv.sentAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo' })}.</p>}
      {err && <p className="err">{err}</p>}
      {waApi && !other && <button type="button" className="adm-link-btn" onClick={() => setOther(true)}>Other ways to send</button>}
      {other && manual}
      {step === 'desktop' && (
        <ol className="adm-inv-steps">
          <li><b>{pdfName(inv)}</b> was downloaded to this computer.</li>
          <li>In the WhatsApp chat that opened, press <b>Send</b> for the message.</li>
          <li>Drag the PDF into the chat (or click <b>+</b> → <b>Document</b> and pick it), then press <b>Send</b>.</li>
        </ol>
      )}
      {step === 'shared' && <p className="adm-foot-note">PDF shared. Check it reached {b.name}&apos;s chat.</p>}
    </>
  );
}
