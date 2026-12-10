'use client';
import { useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import CarCard from './CarCard';
import { carTypes } from '@/lib/cars';
import { formatLKR } from '@/lib/pricing';


export default function FleetBrowser({ cars }) {
  const prices = cars.length ? cars.map((c) => c.daily) : [0];
  const maxPrice = Math.max(...prices);
  const minPrice = Math.floor(Math.min(...prices) / 500) * 500;
  const typeList = [...new Set([...carTypes, ...cars.map((c) => c.type)])].filter((t) => cars.some((c) => c.type === t));
  const params = useSearchParams();
  const router = useRouter();
  const initialType = params.get('type');
  const [types, setTypes] = useState(initialType ? [initialType] : []);
  const [trans, setTrans] = useState('');
  const [seats, setSeats] = useState(0);
  const [budget, setBudget] = useState(maxPrice);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('price-asc');

  // keep the dates from the home page search when opening a car
  const dates = params.get('from') && params.get('to') ? { from: params.get('from'), to: params.get('to') } : null;
  const carry = ['from', 'to'].filter((k) => params.get(k)).map((k) => `${k}=${encodeURIComponent(params.get(k))}`).join('&');

  const list = useMemo(() => {
    let r = cars.filter((c) =>
      (types.length === 0 || types.includes(c.type)) &&
      (!trans || c.transmission === trans) &&
      c.seats >= seats &&
      c.daily <= budget &&
      c.name.toLowerCase().includes(q.trim().toLowerCase())
    );
    r = [...r].sort((a, b) => (sort === 'price-asc' ? a.daily - b.daily : sort === 'price-desc' ? b.daily - a.daily : b.seats - a.seats));
    return r;
  }, [cars, types, trans, seats, budget, q, sort]);

  const toggle = (t) => setTypes((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
  const reset = () => { setTypes([]); setTrans(''); setSeats(0); setBudget(maxPrice); setQ(''); router.replace('/fleet'); };

  return (
    <div className="fleet">
      <aside className="filters">
        <h4>Search</h4>
        <input className="input" placeholder="e.g. Prius" value={q} onChange={(e) => setQ(e.target.value)} />
        <h4>Car type</h4>
        <div className="chips">
          {typeList.map((t) => <button key={t} className={`chip ${types.includes(t) ? 'on' : ''}`} onClick={() => toggle(t)}>{t}</button>)}
        </div>
        <h4>Gearbox</h4>
        <div className="chips">
          {['', 'Automatic', 'Manual'].map((t) => <button key={t || 'any'} className={`chip ${trans === t ? 'on' : ''}`} onClick={() => setTrans(t)}>{t || 'Any'}</button>)}
        </div>
        <h4>Seats</h4>
        <div className="chips">
          {[0, 5, 7, 12].map((n) => <button key={n} className={`chip ${seats === n ? 'on' : ''}`} onClick={() => setSeats(n)}>{n ? `${n}+` : 'Any'}</button>)}
        </div>
        <h4>Max price per day</h4>
        <input type="range" min={minPrice} max={maxPrice} step={500} value={budget} onChange={(e) => setBudget(+e.target.value)} />
        <div className="range-row num"><span>{formatLKR(minPrice)}</span><b style={{ color: 'var(--ink)' }}>{formatLKR(budget)}</b></div>
        <button className="btn btn-ghost btn-block" style={{ marginTop: 20 }} onClick={reset}>Clear filters</button>
      </aside>
      <div>
        <div className="fleet-bar">
          <p><b style={{ color: 'var(--ink)' }}>{list.length}</b> {list.length === 1 ? 'car' : 'cars'} available</p>
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="seats">Most seats</option>
          </select>
        </div>
        {list.length ? (
          <div className="grid-cars">{list.map((c) => <CarCard key={c.slug} car={c} dates={dates} query={carry ? `?${carry}` : ''} />)}</div>
        ) : (
          <div className="empty">No cars match these filters. <button className="link" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={reset}>Clear filters</button></div>
        )}
      </div>
    </div>
  );
}
