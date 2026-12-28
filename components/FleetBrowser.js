'use client';
import { Suspense, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import CarCard from './CarCard';
import { carTypes } from '@/lib/cars';
import { formatLKR } from '@/lib/pricing';
import { Search, Car, Cog, Users, Tag } from './Icons';

const Refresh = () => (<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>);


function FleetList({ cars, type = '', from = '', to = '' }) {
  const prices = cars.length ? cars.map((c) => c.daily) : [0];
  const maxPrice = Math.max(...prices);
  const minPrice = Math.floor(Math.min(...prices) / 500) * 500;
  const typeList = [...new Set([...carTypes, ...cars.map((c) => c.type)])].filter((t) => cars.some((c) => c.type === t));
  const router = useRouter();
  const [types, setTypes] = useState(type ? [type] : []);
  const [trans, setTrans] = useState('');
  const [seats, setSeats] = useState(0);
  const [budget, setBudget] = useState(maxPrice);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('price-asc');

  // keep the dates from the home page search when opening a car
  const dates = from && to ? { from, to } : null;
  const carry = [['from', from], ['to', to]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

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
        <h4><Search /> Search</h4>
        <div className="fl-search"><Search /><input className="input" placeholder="e.g. Aqua, Wagon R" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cars" /></div>
        <h4><Car /> Car type</h4>
        <div className="chips">
          {typeList.map((t) => <button key={t} className={`chip ${types.includes(t) ? 'on' : ''}`} onClick={() => toggle(t)}>{t}</button>)}
        </div>
        <h4><Cog /> Gearbox</h4>
        <div className="chips">
          {['', 'Automatic', 'Manual'].map((t) => <button key={t || 'any'} className={`chip ${trans === t ? 'on' : ''}`} onClick={() => setTrans(t)}>{t || 'Any'}</button>)}
        </div>
        <h4><Users /> Seats</h4>
        <div className="chips">
          {[0, 5, 7, 12].map((n) => <button key={n} className={`chip ${seats === n ? 'on' : ''}`} onClick={() => setSeats(n)}>{n ? `${n}+` : 'Any'}</button>)}
        </div>
        <h4><Tag /> Max price per day</h4>
        <input type="range" min={minPrice} max={maxPrice} step={500} value={budget} onChange={(e) => setBudget(+e.target.value)} />
        <div className="range-row num"><span>{formatLKR(minPrice)}</span><b style={{ color: 'var(--ink)' }}>{formatLKR(budget)}</b></div>
        <button className="fl-clear" onClick={reset}><Refresh /> Clear filters</button>
      </aside>
      <div>
        <div className="fleet-bar">
          <p className="fl-count"><b className="num">{list.length}</b> {list.length === 1 ? 'car' : 'cars'} available</p>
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

// The type and dates come from the page address (?type=…&from=…&to=…), which is only known in the browser.
function FromUrl({ cars }) {
  const sp = useSearchParams();
  const q = (k) => sp.get(k) || '';
  return <FleetList cars={cars} type={q('type')} from={q('from')} to={q('to')} />;
}

// The full car list is the fallback, so it is in the page's HTML for Google and shows before the scripts load.
export default function FleetBrowser({ cars }) {
  return (
    <Suspense fallback={<FleetList cars={cars} />}>
      <FromUrl cars={cars} />
    </Suspense>
  );
}
