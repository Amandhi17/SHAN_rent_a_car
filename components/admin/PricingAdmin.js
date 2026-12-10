'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatLKR } from '@/lib/pricing';
import { Empty } from './ui';
import { Tag, Activity, Zap, Wallet } from '../Icons';

const FIELDS = [['daily', 'Price / day', 100], ['kmPerDay', 'Km / day', 10], ['extraKm', 'Extra km', 5]];
const pick = (c) => Object.fromEntries(FIELDS.map(([k]) => [k, String(c[k] ?? 0)]));

export default function PricingAdmin({ cars: initialCars, canSave }) {
  const router = useRouter();
  const [cars, setCars] = useState(initialCars);
  const [saved, setSaved] = useState(() => Object.fromEntries(initialCars.map((c) => [c.slug, pick(c)])));
  const [edit, setEdit] = useState(saved);
  const [category, setCategory] = useState('all');
  const [saving, setSaving] = useState('');
  const [note, setNote] = useState({ ok: '', err: '' });
  const [bulk, setBulk] = useState({ dir: 'up', value: '10', unit: '%', round: '50' });

  const types = [...new Set(cars.map((c) => c.type))];
  const shown = cars.filter((c) => category === 'all' || c.type === category);
  const dirty = (slug) => FIELDS.some(([k]) => edit[slug][k] !== saved[slug][k]);
  const changed = cars.filter((c) => dirty(c.slug));
  const set = (slug, k) => (e) => setEdit((all) => ({ ...all, [slug]: { ...all[slug], [k]: e.target.value } }));

  const prices = cars.map((c) => Number(saved[c.slug].daily) || 0).filter(Boolean);
  const avg = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;

  // change the daily price of every car shown, as a preview (nothing is saved yet)
  function applyBulk() {
    const v = Number(bulk.value) || 0;
    if (!v) return;
    const r = Number(bulk.round) || 1;
    setEdit((all) => {
      const next = { ...all };
      for (const c of shown) {
        const cur = Number(all[c.slug].daily) || 0;
        let n = bulk.unit === '%' ? cur * (1 + ((bulk.dir === 'up' ? 1 : -1) * v) / 100) : cur + (bulk.dir === 'up' ? 1 : -1) * v;
        n = Math.max(0, Math.round(n / r) * r);
        next[c.slug] = { ...all[c.slug], daily: String(n) };
      }
      return next;
    });
    setNote({ ok: `New prices are shown below for ${shown.length} car${shown.length === 1 ? '' : 's'}. Check them, then click “Save all changes”.`, err: '' });
  }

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
      <div className="adm-vsum">
        <div><span className="ic ok"><Tag /></span><p><b className="num">{formatLKR(prices.length ? Math.min(...prices) : 0)}</b><small>Lowest per day</small></p></div>
        <div><span className="ic"><Activity /></span><p><b className="num">{formatLKR(avg)}</b><small>Average per day</small></p></div>
        <div><span className="ic"><Wallet /></span><p><b className="num">{formatLKR(prices.length ? Math.max(...prices) : 0)}</b><small>Highest per day</small></p></div>
        <div><span className={`ic ${changed.length ? 'warn' : ''}`}><Zap /></span><p><b>{changed.length}</b><small>{changed.length ? 'Unsaved changes' : 'All prices saved'}</small></p></div>
      </div>

      {!canSave && <div className="adm-alert"><b>Read only</b><span>The database is not connected (MONGODB_URI), so prices cannot be saved.</span></div>}

      <div className="adm-card adm-panel">
        <div className="adm-bulk">
          <div className="adm-bulk-title"><Zap /> <b>Bulk price change</b></div>
          <div className="adm-bulk-form">
            <select className="adm-select" value={bulk.dir} onChange={(e) => setBulk({ ...bulk, dir: e.target.value })} aria-label="Increase or decrease">
              <option value="up">Increase</option>
              <option value="down">Decrease</option>
            </select>
            <input className="adm-num sm" type="number" min="0" value={bulk.value} onChange={(e) => setBulk({ ...bulk, value: e.target.value })} aria-label="Amount" />
            <div className="adm-seg">
              {['%', 'Rs'].map((u) => <button key={u} type="button" className={bulk.unit === u ? 'on' : ''} onClick={() => setBulk({ ...bulk, unit: u })}>{u}</button>)}
            </div>
            <span className="adm-muted">for</span>
            <select className="adm-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Which cars">
              <option value="all">All cars ({cars.length})</option>
              {types.map((t) => <option key={t} value={t}>{t} ({cars.filter((c) => c.type === t).length})</option>)}
            </select>
            <select className="adm-select" value={bulk.round} onChange={(e) => setBulk({ ...bulk, round: e.target.value })} aria-label="Rounding">
              <option value="1">No rounding</option>
              <option value="50">Round to Rs. 50</option>
              <option value="100">Round to Rs. 100</option>
              <option value="500">Round to Rs. 500</option>
            </select>
            <button className="adm-act" onClick={applyBulk} disabled={!canSave}>Preview</button>
          </div>
        </div>
        {note.ok && <p className="admin-ok" style={{ margin: '0 0 12px' }}>{note.ok}</p>}
        {note.err && <p className="err" style={{ margin: '0 0 12px' }}>{note.err}</p>}

        <div className="adm-table-wrap">
          <table className="adm-table adm-pricing adm-cards">
            <thead>
              <tr><th>Vehicle</th>{FIELDS.map(([k, label]) => <th key={k}>{label}{k !== 'kmPerDay' ? ' (Rs.)' : ''}</th>)}<th className="r"></th></tr>
            </thead>
            <tbody>
              {shown.map((c) => {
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
