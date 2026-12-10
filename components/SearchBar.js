'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { carTypes } from '@/lib/cars';

function iso(d) {
  return d.toISOString().slice(0, 10);
}

export default function SearchBar() {
  const router = useRouter();
  const today = new Date();
  const [from, setFrom] = useState(iso(new Date(today.getTime() + 86400000)));
  const [to, setTo] = useState(iso(new Date(today.getTime() + 4 * 86400000)));
  const [type, setType] = useState('');

  function submit(e) {
    e.preventDefault();
    const q = new URLSearchParams({ from, to });
    if (type) q.set('type', type);
    router.push('/fleet?' + q.toString());
  }

  return (
    <form className="search" onSubmit={submit}>
      <div className="field">
        <label htmlFor="s-from">Pick-up date</label>
        <input id="s-from" type="date" value={from} min={iso(today)} onChange={(e) => setFrom(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="s-to">Return date</label>
        <input id="s-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="s-type">Car type</label>
        <select id="s-type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Any type</option>
          {carTypes.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <button className="btn btn-dark" type="submit">Find a car</button>
    </form>
  );
}
