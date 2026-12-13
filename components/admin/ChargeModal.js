'use client';
import { useEffect, useState } from 'react';
import { formatLKR } from '@/lib/pricing';
import { CHARGE_TYPES, DEFAULT_RATES, qtyText } from '@/lib/charges';
import { chargesOf } from '@/lib/payments';
import { Plus, X, Car, User, Clock, Zap, Shield, Tag, Fuel } from '../Icons';

const ICONS = { km: Car, driver: User, late: Clock, fuel: Fuel, cleaning: Zap, damage: Shield, other: Tag };

// "Add extra charge" pop-up: extra km, driver, late return, fuel, cleaning, damage or other.
export default function ChargeModal({ b, car, rates = DEFAULT_RATES, onClose, onDone }) {
  const [type, setType] = useState('km');
  const [qty, setQty] = useState('');
  const [rate, setRate] = useState('');
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [name, unit, help] = CHARGE_TYPES[type];

  // the usual rate for each type (the admin can change it for this charge)
  const usual = { km: Number(car?.extraKm) || 0, driver: rates.driverDaily, late: rates.lateHourly }[type] || 0;
  useEffect(() => {
    setRate(usual ? String(usual) : '');
    setQty(type === 'driver' ? String(Number(b.days) || 1) : '');
    setErr('');
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const num = (v) => Math.round(Number(v) || 0);
  const total = unit ? num(qty) * num(rate) : num(amount);
  const before = chargesOf(b);
  const digits = (set) => (e) => { set(e.target.value.replace(/[^0-9]/g, '')); setErr(''); };

  async function save(e) {
    e.preventDefault();
    if (unit && num(qty) < 1) return setErr(`Please enter the number of ${unit}s.`);
    if (unit && num(rate) < 1) return setErr(`Please enter the rate per ${unit}.`);
    if (type === 'other' && !label.trim()) return setErr('Please type what the charge is for.');
    if (total < 1) return setErr('Please enter the amount.');
    setBusy(true);
    const res = await fetch('/api/admin/charges', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: b.id, type, qty, rate, amount, label, note }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setErr(res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not add the charge.');
    onDone(data.booking, data.charge);
  }

  return (
    <div className="adm-modal-bg chg-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="adm-modal chg-modal" role="dialog" aria-modal="true" aria-label="Add extra charge" onSubmit={save} noValidate>
        <button type="button" className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="exp-form-head">
          <span className="exp-form-ic chg-ic"><Plus /></span>
          <div>
            <h2>Add extra charge</h2>
            <p>{b.id} · {b.name} · {b.carName}</p>
          </div>
        </div>

        <div className="chg-types" role="radiogroup" aria-label="Type of charge">
          {Object.entries(CHARGE_TYPES).map(([k, [l]]) => {
            const Icon = ICONS[k];
            return (
              <button type="button" role="radio" aria-checked={type === k} key={k} className={type === k ? 'on' : ''} onClick={() => setType(k)}>
                <Icon /> <span>{l}</span>
              </button>
            );
          })}
        </div>
        <p className="chg-help">{help}</p>

        {type === 'other' && (
          <label className="exp-field"><span>What is it for?</span>
            <input className="input" maxLength={60} placeholder="e.g. Airport drop, Toll fees" value={label} onChange={(e) => { setLabel(e.target.value); setErr(''); }} />
          </label>
        )}

        {unit ? (
          <div className="exp-two">
            <label className="exp-field"><span>{unit === 'km' ? 'Extra km driven' : unit === 'day' ? 'Number of days' : 'Hours late'}</span>
              <input className="input exp-amount num" inputMode="numeric" placeholder="0" autoFocus value={qty} onChange={digits(setQty)} />
            </label>
            <label className="exp-field"><span>Rate per {unit} (Rs.){usual ? <em> · usual {formatLKR(usual)}</em> : null}</span>
              <input className="input exp-amount num" inputMode="numeric" placeholder="0" value={rate} onChange={digits(setRate)} />
            </label>
          </div>
        ) : (
          <label className="exp-field"><span>Amount (Rs.)</span>
            <input className="input exp-amount num" inputMode="numeric" placeholder="0" autoFocus value={amount} onChange={digits(setAmount)} />
          </label>
        )}

        <label className="exp-field"><span>Note <em>(optional)</em></span>
          <input className="input" maxLength={120} placeholder={type === 'km' ? 'e.g. Odometer 45,210 → 45,650' : type === 'damage' ? 'e.g. Scratch on rear bumper' : 'Shown on the invoice'} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="chg-calc">
          <div><span>{unit && total ? `${name}: ${qtyText(num(qty), unit)} × ${formatLKR(num(rate))}` : type === 'other' ? label || 'Extra charge' : name}</span><b className="num">{formatLKR(total)}</b></div>
          <div className="tot"><span>New total</span><b className="num">{formatLKR(before)} <i>→</i> {formatLKR(before + total)}</b></div>
        </div>

        {err && <p className="err">{err}</p>}

        <div className="adm-modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn chg-save" disabled={busy}><Plus /> {busy ? 'Adding…' : `Add charge${total ? ` · ${formatLKR(total)}` : ''}`}</button>
        </div>
      </form>
    </div>
  );
}
