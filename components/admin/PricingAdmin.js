'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatLKR } from '@/lib/pricing';
import { Empty } from './ui';

const FIELDS = [['daily', 'Price / day', 100], ['kmPerDay', 'Km / day', 10], ['extraKm', 'Extra km', 5]];
const pick = (c) => Object.fromEntries(FIELDS.map(([k]) => [k, String(c[k] ?? 0)]));

export default function PricingAdmin({ cars: initialCars, canSave }) {
  const router = useRouter();
  const [cars, setCars] = useState(initialCars);
  const [saved, setSaved] = useState(() => Object.fromEntries(initialCars.map((c) => [c.slug, pick(c)])));
  const [edit, setEdit] = useState(saved);
  const [saving, setSaving] = useState('');
  const [note, setNote] = useState({ ok: '', err: '' });

  const dirty = (slug) => FIELDS.some(([k]) => edit[slug][k] !== saved[slug][k]);
  const changed = cars.filter((c) => dirty(c.slug));
  const set = (slug, k) => (e) => setEdit((all) => ({ ...all, [slug]: { ...all[slug], [k]: e.target.value } }));

  async function saveAll() {
    const list = cars.filter((c) => dirty(c.slug));
    const bad = list.find((c) => !(Number(edit[c.slug].daily) > 0));
    if (bad) return setNote({ ok: '', err: `Please enter a price per day for ${bad.name}.` });
    setNote({ ok: '', err: '' });
    let done = 0;
    for (const car of list) {
      setSaving(`Saving ${done + 1} of ${list.length}…`);
      const values = Object.fromEntries(FIELDS.map(([k]) => [k, Number(edit[car.slug][k]) || 0]));
      const res = await fetch('/api/cars', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...car, ...values }) }).catch(() => null);
      const data = res ? await res.json().catch(() => ({})) : {};
      if (!res || !res.ok) {
        setSaving('');
        return setNote({ ok: done ? `${done} saved.` : '', err: res?.status === 401 ? 'Your login has expired. Please log in again.' : `${car.name}: ${data.error || 'could not save'}` });
      }
      setCars((all) => all.map((x) => (x.slug === car.slug ? data.car : x)));
      setSaved((s) => ({ ...s, [car.slug]: pick(data.car) }));
      setEdit((s) => ({ ...s, [car.slug]: pick(data.car) }));
      done += 1;
    }
    setSaving('');
    setNote({ ok: `✓ ${done} car${done === 1 ? '' : 's'} updated — new prices are live on the website.`, err: '' });
    router.refresh();
  }

  const undo = () => { setEdit(saved); setNote({ ok: '', err: '' }); };

  if (cars.length === 0) return <div className="adm-card adm-panel"><Empty>No vehicles yet. Add cars on the Vehicles page first.</Empty></div>;


  return (
    <>
      {!canSave && <div className="adm-alert"><b>Read only</b><span>The database is not connected (MONGODB_URI), so prices cannot be saved.</span></div>}

      <div className="adm-card adm-panel">
        {note.ok && <p className="admin-ok" style={{ margin: '0 0 12px' }}>{note.ok}</p>}
        {note.err && <p className="err" style={{ margin: '0 0 12px' }}>{note.err}</p>}

        <div className="adm-table-wrap">
          <table className="adm-table adm-pricing adm-cards">
            <thead>
              <tr><th>Vehicle</th>{FIELDS.map(([k, label]) => <th key={k}>{label}{k !== 'kmPerDay' ? ' (Rs.)' : ''}</th>)}<th className="r"></th></tr>
            </thead>
            <tbody>
              {cars.map((c) => {
                const now = Number(edit[c.slug].daily) || 0;
                const was = Number(saved[c.slug].daily) || 0;
                const diff = was ? Math.round(((now - was) / was) * 1000) / 10 : 0;
                return (
                  <tr key={c.slug} className={dirty(c.slug) ? 'is-open' : ''}>
                    <td className="cm">
                      <span className="adm-veh">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <span className="adm-thumb"><img src={c.images[0]} alt="" /></span>
                        <span><b>{c.name}</b><small className="adm-sub">{c.type}</small></span>
                      </span>
                    </td>
                    {FIELDS.map(([k, label, step]) => (
                      <td key={k} data-label={`${label}${k !== 'kmPerDay' ? ' (Rs.)' : ''}`}>
                        <input className={`adm-num ${edit[c.slug][k] !== saved[c.slug][k] ? 'changed' : ''}`} type="number" min="0" step={step} value={edit[c.slug][k]} onChange={set(c.slug, k)} disabled={!canSave} aria-label={`${c.name} ${k}`} />
                        {k === 'daily' && now !== was && <small className={`adm-diff ${diff > 0 ? 'up' : 'down'}`}>{formatLKR(was)} → {diff > 0 ? '+' : ''}{diff}%</small>}
                      </td>
                    ))}
                    <td className={`r ca ${dirty(c.slug) ? '' : 'empty'}`}>{dirty(c.slug) && <button className="adm-act" onClick={() => setEdit((s) => ({ ...s, [c.slug]: saved[c.slug] }))} title="Undo changes for this car">Undo</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {changed.length > 0 && (
        <div className="adm-savebar">
          <span><b>{changed.length}</b> car{changed.length === 1 ? '' : 's'} changed</span>
          <span style={{ flex: 1 }} />
          {saving && <span className="adm-muted">{saving}</span>}
          <button className="btn btn-ghost btn-sm" onClick={undo} disabled={!!saving}>Undo all</button>
          <button className="btn btn-primary btn-sm" onClick={saveAll} disabled={!canSave || !!saving}>Save all changes</button>
        </div>
      )}
    </>
  );
}

// Usual rates for extra charges on bookings (the admin can still change them per booking).
export function ChargeRates({ initial, canSave }) {
  const [r, setR] = useState({ driverDaily: String(initial.driverDaily), lateHourly: String(initial.lateHourly) });
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState({ ok: '', err: '' });
  const dirty = Number(r.driverDaily) !== saved.driverDaily || Number(r.lateHourly) !== saved.lateHourly;
  const set = (k) => (e) => { setR((x) => ({ ...x, [k]: e.target.value.replace(/[^0-9]/g, '') })); setNote({ ok: '', err: '' }); };

  async function save() {
    setBusy(true);
    const res = await fetch('/api/admin/rates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ driverDaily: Number(r.driverDaily) || 0, lateHourly: Number(r.lateHourly) || 0 }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setNote({ ok: '', err: res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not save.' });
    setSaved(data.rates);
    setNote({ ok: '✓ Saved. New extra charges will use these rates.', err: '' });
  }

  return (
    <div className="adm-card adm-panel rates-card">
      <div className="adm-panel-head">
        <div>
          <h2>Extra charge rates</h2>
          <p className="adm-muted">Used when you add a driver or late return charge to a booking. You can still change the rate for one booking. Extra km uses each car&apos;s rate above.</p>
        </div>
      </div>
      <div className="rates-grid">
        <label className="exp-field"><span>Driver · per day (Rs.)</span>
          <input className="input num" inputMode="numeric" value={r.driverDaily} onChange={set('driverDaily')} disabled={!canSave} />
        </label>
        <label className="exp-field"><span>Late return · per hour (Rs.)</span>
          <input className="input num" inputMode="numeric" value={r.lateHourly} onChange={set('lateHourly')} disabled={!canSave} />
        </label>
        <button type="button" className="btn btn-primary" disabled={!canSave || !dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save rates'}</button>
      </div>
      {note.ok && <p className="admin-ok" style={{ margin: '12px 0 0' }}>{note.ok}</p>}
      {note.err && <p className="err" style={{ margin: '12px 0 0' }}>{note.err}</p>}
    </div>
  );
}
