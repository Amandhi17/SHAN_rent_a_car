'use client';
import { useEffect, useState } from 'react';
import { formatLKR } from '@/lib/pricing';
import { PAY_METHODS } from '@/lib/finance';
import { chargesOf, paidOf, balanceOf } from '@/lib/payments';
import { sendTo } from './Invoices';
import { Wallet, X, Plus } from '../Icons';

// The "Pay" pop-up: add an advance or the full payment for a booking.
export default function PayModal({ b, car, today, start = 'advance', title = 'Add payment', saveLabel = '', onClose, onDone }) {
  const charges = chargesOf(b);
  const paid = paidOf(b);
  const due = balanceOf(b);
  const [kind, setKind] = useState(start);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [km, setKm] = useState('');
  const [otherLabel, setOtherLabel] = useState('');
  const [other, setOther] = useState('');
  const [invoice, setInvoice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const rate = Number(car?.extraKm) || 0;
  const extra = kind === 'full' ? Math.max(0, Math.round(Number(km) || 0)) * rate + Math.max(0, Math.round(Number(other) || 0)) : 0;
  const typed = Math.round(Number(amount) || 0);
  const pay = kind === 'full' ? due + extra : typed;
  const after = kind === 'full' ? 0 : Math.max(0, due - typed);

  async function save(e) {
    e.preventDefault();
    setErr('');
    if (kind === 'advance') {
      if (typed < 1) return setErr('Please enter the amount the customer paid.');
      if (typed > due) return setErr(`That is more than the balance (${formatLKR(due)}). Choose “Full payment” instead.`);
    }
    if (pay < 1) return setErr('Nothing to pay — this booking is fully paid.');
    const tab = invoice ? window.open('', '_blank') : null; // opened on the click so pop-up blockers allow it
    setBusy(true);
    const res = await fetch('/api/admin/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, kind, amount: typed, method, date, note, extraKm: km, otherLabel, otherAmount: other, invoice }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) { tab?.close(); return setErr(res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not save the payment.'); }
    if (data.invoice) sendTo(tab, data.booking, data.invoice); else tab?.close();
    onDone(data.booking, data.payment, data.invoice);
  }

  return (
    <div className="adm-modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="adm-modal pay-modal" role="dialog" aria-modal="true" aria-label={title} onSubmit={save} noValidate>
        <button type="button" className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="exp-form-head">
          <span className="exp-form-ic pay-ic"><Wallet /></span>
          <div>
            <h2>{title}</h2>
            <p>{b.id} · {b.name} · {b.carName}</p>
          </div>
        </div>

        <div className="pay-sum num">
          <div><small>Total</small><b>{formatLKR(charges)}</b></div>
          <div><small>Paid so far</small><b className="ok">{formatLKR(paid)}</b></div>
          <div className="due"><small>Balance due</small><b>{formatLKR(due)}</b></div>
        </div>

        <div className="pay-kinds" role="radiogroup" aria-label="Payment type">
          <button type="button" role="radio" aria-checked={kind === 'advance'} className={kind === 'advance' ? 'on' : ''} onClick={() => setKind('advance')}>
            <b>Advance payment</b><small>Customer pays part now</small>
          </button>
          <button type="button" role="radio" aria-checked={kind === 'full'} className={kind === 'full' ? 'on' : ''} onClick={() => setKind('full')}>
            <b>Full payment</b><small>Pays the whole balance</small>
          </button>
        </div>

        {kind === 'advance' ? (
          <label className="exp-field"><span>Advance amount (Rs.)</span>
            <input className="input exp-amount num" inputMode="numeric" placeholder="0" autoFocus value={amount} onChange={(e) => { setAmount(e.target.value.replace(/[^0-9]/g, '')); setErr(''); }} />
            <em className={`pay-after${typed > due ? ' bad' : ''}`}>{typed > due ? `More than the balance (${formatLKR(due)})` : `Balance after this payment: ${formatLKR(after)}`}</em>
          </label>
        ) : (
          <div className="pay-full">
            <div className="pay-full-row"><span>Amount to receive</span><b className="num">{formatLKR(pay)}</b></div>
            {!extrasOpen ? (
              <button type="button" className="pay-extra-btn" onClick={() => setExtrasOpen(true)}><Plus /> Add extra km or other charges</button>
            ) : (
              <div className="pay-extras">
                <label className="exp-field"><span>Extra km driven <em>({formatLKR(rate)} / km)</em></span>
                  <input className="input" inputMode="numeric" placeholder="0" value={km} onChange={(e) => setKm(e.target.value.replace(/[^0-9]/g, ''))} />
                </label>
                <div className="exp-two">
                  <label className="exp-field"><span>Other charge <em>(optional)</em></span>
                    <input className="input" maxLength={60} placeholder="e.g. Fuel top-up" value={otherLabel} onChange={(e) => setOtherLabel(e.target.value)} />
                  </label>
                  <label className="exp-field"><span>Amount (Rs.)</span>
                    <input className="input" inputMode="numeric" placeholder="0" value={other} onChange={(e) => setOther(e.target.value.replace(/[^0-9]/g, ''))} />
                  </label>
                </div>
                {extra > 0 && <p className="pay-after">Balance {formatLKR(due)} + extra charges {formatLKR(extra)}</p>}
              </div>
            )}
          </div>
        )}

        <div className="exp-two">
          <div className="exp-field"><span>Paid by</span>
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
              {PAY_METHODS.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <label className="exp-field"><span>Date paid</span>
            <input className="input" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>

        <label className="exp-field"><span>Note <em>(optional)</em></span>
          <input className="input" maxLength={200} placeholder="e.g. Bank ref 55821" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <label className="pay-check">
          <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} />
          <span>Make the {kind === 'full' ? 'final' : 'advance'} invoice and send it on WhatsApp</span>
        </label>

        {err && <p className="err">{err}</p>}

        <div className="adm-modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn pay-save" disabled={busy}>{busy ? 'Saving…' : `${saveLabel || 'Save payment'}${pay > 0 ? ` · ${formatLKR(pay)}` : ''}`}</button>
        </div>
      </form>
    </div>
  );
}
