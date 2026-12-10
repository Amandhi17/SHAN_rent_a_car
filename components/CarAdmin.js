'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { carTypes } from '@/lib/cars';
import { formatLKR } from '@/lib/pricing';
import { niceDate } from '@/lib/format';
import { Badge, Empty } from './admin/ui';
import ExportMenu from './admin/ExportMenu';
import { exportPdf } from './admin/pdfExport';
import { Search, Plus, Pencil, Trash, Seat, Eye, EyeOff, Lock, X, Check, Car, CheckCircle, Calendar, Tag, Gear, Fuel, Grid, List } from './Icons';

const blank = { slug: '', name: '', year: '', type: 'Hatchback', seats: 4, bags: '', transmission: 'Automatic', fuel: 'Petrol', daily: '', kmPerDay: 200, extraKm: '', deposit: '', driverOnly: false, hidden: false, images: [], summary: '', features: '', order: '' };
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const fuels = ['Petrol', 'Hybrid', 'Diesel', 'Electric'];

// Shrink big phone photos before upload (max 2000px, JPEG) so uploads are fast and under the limit.
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 3 * 1024 * 1024) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

export default function CarAdmin({ initialCars, canSave, canUpload, statuses = {}, carStats = {}, startNew = false }) {
  const [cars, setCars] = useState(initialCars);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all'); // status
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('order');
  const [view, setView] = useState('table');
  const [toggling, setToggling] = useState('');
  const [viewing, setViewing] = useState(null); // car shown in the View window
  const [deleting, setDeleting] = useState(null); // car waiting for the admin password
  const [form, setForm] = useState(null); // car being edited, or null
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({ ok: '', err: '' });
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const topRef = useRef(null);

  const open = (f, fresh) => {
    setForm(f);
    setIsNew(fresh);
    setMsg({ ok: '', err: '' });
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };
  const edit = (c) => open({ ...blank, ...c, year: c.year || '', bags: c.bags || '', deposit: c.deposit || '', features: (c.features || []).join(', ') }, false);
  const add = () => open({ ...blank, order: (cars.length + 1) * 10 }, true);
  // "Add new vehicle" from the dashboard opens the form straight away
  useEffect(() => { if (startNew && canSave) add(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!viewing && !deleting) return;
    const onKey = (e) => e.key === 'Escape' && (setViewing(null), setDeleting(null));
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewing, deleting]);

  const stateOf = (c) => (c.hidden ? { state: 'hidden' } : statuses[c.slug]?.state === 'hidden' ? { state: 'available' } : statuses[c.slug] || { state: 'available' });
  const types = [...new Set(cars.map((c) => c.type))];
  const statOf = (c) => carStats[c.slug] || { bookings: 0, revenue: 0, usage: 0 };
  const counts = useMemo(() => {
    const n = { all: cars.length, available: 0, booked: 0, hidden: 0 };
    for (const c of cars) n[stateOf(c).state] += 1;
    return n;
  }, [cars, statuses]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = cars.filter((c) => {
      const okStatus = filter === 'all' || stateOf(c).state === filter;
      const okType = category === 'all' || c.type === category;
      return okStatus && okType && (!term || `${c.name} ${c.type} ${c.fuel} ${c.transmission}`.toLowerCase().includes(term));
    });
    const by = {
      order: (a, b) => (a.order ?? 100) - (b.order ?? 100) || a.daily - b.daily,
      'price-asc': (a, b) => a.daily - b.daily,
      'price-desc': (a, b) => b.daily - a.daily,
      name: (a, b) => a.name.localeCompare(b.name),
      popular: (a, b) => statOf(b).bookings - statOf(a).bookings || statOf(b).revenue - statOf(a).revenue,
    }[sort];
    return [...list].sort(by);
  }, [cars, q, filter, category, sort, statuses, carStats]); // eslint-disable-line react-hooks/exhaustive-deps

  // summary numbers for the cards at the top
  const prices = cars.map((c) => Number(c.daily) || 0).filter(Boolean);
  const avg = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length / 50) * 50 : 0;

  // remember table / grid choice on this computer
  useEffect(() => {
    // phones: the card view fits the screen better than the table
    if (window.matchMedia('(max-width: 760px)').matches) return setView('grid');
    try { const v = localStorage.getItem('shan_admin_cars_view'); if (v === 'grid' || v === 'table') setView(v); } catch {}
  }, []);
  const changeView = (v) => { setView(v); try { localStorage.setItem('shan_admin_cars_view', v); } catch {} };

  // show / hide on the website with one click
  async function toggleHidden(c) {
    setToggling(c.slug);
    setMsg({ ok: '', err: '' });
    const res = await fetch('/api/cars', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...c, hidden: !c.hidden }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setToggling('');
    if (!res || !res.ok) return setMsg({ ok: '', err: res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not update the car.' });
    setCars((list) => list.map((x) => (x.slug === c.slug ? data.car : x)));
    setMsg({ ok: data.car.hidden ? `${c.name} is now hidden from the website.` : `${c.name} is now shown on the website.`, err: '' });
  }

  // download the list as a CSV file (opens in Excel)
  function exportCsv() {
    const head = ['Name', 'Category', 'Seats', 'Gearbox', 'Fuel', 'Price per day (LKR)', 'Km per day', 'Extra km (LKR)', 'Status', 'Bookings', 'Income (LKR)', 'On website'];
    const rows = shown.map((c) => [c.name, c.type, c.seats, c.transmission, c.fuel, c.daily, c.kmPerDay, c.extraKm, { available: 'Available', booked: 'On rent', hidden: 'Hidden' }[stateOf(c).state], statOf(c).bookings, statOf(c).revenue, c.hidden ? 'No' : 'Yes']);
    const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `shan-vehicles-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // branded PDF report of the vehicles shown (same filters as the table)
  function exportPdfReport() {
    const label = { available: 'Available', booked: 'On rent', hidden: 'Hidden' };
    const parts = [category === 'all' ? 'All categories' : category, filter === 'all' ? 'All statuses' : label[filter]];
    if (q.trim()) parts.push(`Search: "${q.trim()}"`);
    parts.push(`${shown.length} vehicle${shown.length === 1 ? '' : 's'}`);
    const totalBookings = shown.reduce((s, c) => s + statOf(c).bookings, 0);
    const totalIncome = shown.reduce((s, c) => s + statOf(c).revenue, 0);
    return exportPdf({
      title: 'Vehicle Report',
      filename: `shan-vehicles-${new Date().toISOString().slice(0, 10)}.pdf`,
      subtitle: parts.join('  |  '),
      summary: [
        { label: 'Total vehicles', value: `${cars.length}  (${types.length} categories)` },
        { label: 'Available now', value: String(counts.available || 0) },
        { label: 'Out on rent', value: String(counts.booked || 0) },
        { label: 'Average per day', value: formatLKR(avg) },
      ],
      columns: [
        { header: '#', align: 'center', width: 9 }, { header: 'Vehicle', bold: true, width: 36 }, { header: 'Category' }, { header: 'Seats', align: 'center' },
        { header: 'Gearbox' }, { header: 'Fuel' }, { header: 'Price / day', align: 'right' }, { header: 'Km / day', align: 'right' }, { header: 'Extra km', align: 'right' },
        { header: 'Bookings', align: 'right' }, { header: 'Income', align: 'right' }, { header: 'Status' }, { header: 'Website', align: 'center' },
      ],
      rows: shown.map((c, i) => [i + 1, c.name, c.type, c.seats, c.transmission, c.fuel, formatLKR(c.daily), `${c.kmPerDay} km`, formatLKR(c.extraKm), statOf(c).bookings, formatLKR(statOf(c).revenue), label[stateOf(c).state], c.hidden ? 'Hidden' : 'Shown']),
      totals: ['', 'Total', '', '', '', '', '', '', '', totalBookings, formatLKR(totalIncome), '', ''],
      status: { col: 11, colors: { Available: 'green', 'On rent': 'red', Hidden: 'grey' } },
    });
  }

  const statusBadge = (c) => {
    const st = stateOf(c);
    return <Badge status={st.state}>{st.state === 'booked' ? `Booked · back ${niceDate(st.until, { weekday: false })}` : undefined}</Badge>;
  };
  const websiteSwitch = (c) => (
    <label className={`adm-switch ${!canSave || toggling === c.slug ? 'off' : ''}`} title={c.hidden ? 'Hidden from website' : 'Shown on website'}>
      <input type="checkbox" checked={!c.hidden} disabled={!canSave || !!toggling} onChange={() => toggleHidden(c)} />
      <span />
    </label>
  );
  const actionButtons = (c) => (
    <>
      <button className="adm-act view" onClick={() => setViewing(c)} title="View details"><Eye /> View</button>
      <button className="adm-act edit" onClick={() => edit(c)} disabled={!canSave || !!busy} title="Edit"><Pencil /> Edit</button>
      <button className="adm-act del" onClick={() => remove(c)} disabled={!canSave || !!busy} title="Delete"><Trash /> Delete</button>
    </>
  );

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v, ...(k === 'name' && isNew ? { slug: slugify(v) } : {}) }));
  };

  async function upload(list) {
    const files = [...list].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    setMsg({ ok: '', err: '' });
    let n = 0;
    for (const original of files) {
      n += 1;
      setBusy(`Uploading photo ${n} of ${files.length}…`);
      const file = await shrink(original);
      const fd = new FormData();
      fd.append('file', file);
      fd.append('name', form.slug || slugify(form.name) || 'car');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg({ ok: '', err: data.error || 'Upload failed' }); break; }
      setForm((f) => ({ ...f, images: [...f.images, data.url] }));
    }
    setBusy('');
    if (fileRef.current) fileRef.current.value = '';
  }

  const moveImg = (i, d) => setForm((f) => { const a = [...f.images]; const j = i + d; if (j < 0 || j >= a.length) return f; [a[i], a[j]] = [a[j], a[i]]; return { ...f, images: a }; });
  const makeMain = (i) => setForm((f) => { const a = [...f.images]; const [x] = a.splice(i, 1); return { ...f, images: [x, ...a] }; });
  const removeImg = (i) => setForm((f) => ({ ...f, images: f.images.filter((_, k) => k !== i) }));

  async function save(e) {
    e.preventDefault();
    if (!form.images.length) return setMsg({ ok: '', err: 'Please add at least one photo.' });
    setBusy('Saving…');
    const res = await fetch('/api/cars', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, create: isNew, slug: form.slug || slugify(form.name), features: String(form.features).split(','), order: form.order === '' ? 100 : form.order }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy('');
    if (res.status === 401) return setMsg({ ok: '', err: 'Your login has expired. Please refresh the page and log in again.' });
    if (!res.ok) return setMsg({ ok: '', err: data.error || 'Could not save' });
    setCars((list) => {
      const others = list.filter((c) => c.slug !== data.car.slug);
      return [...others, data.car].sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.daily - b.daily);
    });
    setForm(null);
    setMsg({ ok: `✓ ${data.car.name} saved — it is now live on the website.`, err: '' });
  }

  // Delete asks for the admin password first (see DeleteConfirm below)
  function remove(c) {
    setViewing(null);
    setDeleting(c);
  }

  function deleted(c) {
    setCars((list) => list.filter((x) => x.slug !== c.slug));
    if (form?.slug === c.slug) setForm(null);
    setDeleting(null);
    setMsg({ ok: `${c.name} deleted.`, err: '' });
  }

  return (
    <>
      <div ref={topRef} style={{ scrollMarginTop: 90 }} />
      {msg.ok && <p className="admin-ok">{msg.ok}</p>}

      {form && (
        <form className="panel admin-form" onSubmit={save} style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 22, marginBottom: 18 }}>{isNew ? 'Add a new vehicle' : `Edit ${form.name}`}</h3>

          <h4 className="admin-sub">Photos <span className="note">— the ★ main photo is shown first on the website</span></h4>
          <div
            className={`dropzone ${drag ? 'on' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); if (canUpload && !busy) upload(e.dataTransfer.files); }}
          >
            {form.images.length > 0 && (
              <div className="phs">
                {form.images.map((src, i) => (
                  <div key={src + i} className={`ph ${i === 0 ? 'main' : ''}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                    {i === 0 ? <span className="ph-badge">★ Main</span> : <button type="button" className="ph-badge as-btn" onClick={() => makeMain(i)}>Set as main</button>}
                    <div className="ph-tools">
                      <button type="button" onClick={() => moveImg(i, -1)} disabled={i === 0} aria-label="Move left">←</button>
                      <button type="button" className="danger" onClick={() => removeImg(i)}>Remove</button>
                      <button type="button" onClick={() => moveImg(i, 1)} disabled={i === form.images.length - 1} aria-label="Move right">→</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="drop-cta">
              <button type="button" className="btn btn-primary" disabled={!canUpload || !!busy} onClick={() => fileRef.current?.click()}>
                {form.images.length ? '+ Add more photos' : '+ Upload photos'}
              </button>
              <span className="note">or drag &amp; drop photos here · JPG, PNG or WebP</span>
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
          </div>

          <h4 className="admin-sub">Details</h4>
          <div className="form-grid">
            <div><label className="lbl">Car name *</label><input className="input" value={form.name} onChange={set('name')} required placeholder="Toyota Axio" /></div>
            <div><label className="lbl">Type</label><input className="input" list="car-types" value={form.type} onChange={set('type')} /><datalist id="car-types">{carTypes.map((t) => <option key={t} value={t} />)}</datalist></div>
            <div><label className="lbl">Price per day (LKR) *</label><input className="input" type="number" min="0" step="100" value={form.daily} onChange={set('daily')} required /></div>
            <div><label className="lbl">Km included per day</label><input className="input" type="number" min="0" value={form.kmPerDay} onChange={set('kmPerDay')} /></div>
            <div><label className="lbl">Extra km charge (LKR / km)</label><input className="input" type="number" min="0" value={form.extraKm} onChange={set('extraKm')} /></div>
            <div><label className="lbl">Seats</label><input className="input" type="number" min="1" max="60" value={form.seats} onChange={set('seats')} /></div>
            <div><label className="lbl">Gearbox</label><select className="input" value={form.transmission} onChange={set('transmission')}><option>Automatic</option><option>Manual</option></select></div>
            <div><label className="lbl">Fuel</label><input className="input" list="fuels" value={form.fuel} onChange={set('fuel')} /><datalist id="fuels">{fuels.map((t) => <option key={t} value={t} />)}</datalist></div>
            <div><label className="lbl">Year <span className="note">optional</span></label><input className="input" type="number" min="1980" max="2100" value={form.year} onChange={set('year')} /></div>
            <div className="full"><label className="lbl">Short description</label><textarea className="input" rows={2} value={form.summary} onChange={set('summary')} placeholder="A comfortable sedan, great for family trips." /></div>
            <div className="full"><label className="lbl">Features <span className="note">separate with commas</span></label><input className="input" value={form.features} onChange={set('features')} placeholder="Reverse camera, Bluetooth, Colour: White" /></div>
            <div><label className="lbl">Display order <span className="note">lower number = shown first</span></label><input className="input" type="number" value={form.order} onChange={set('order')} /></div>
            <label className="extra" style={{ borderBottom: 0, alignSelf: 'end' }}><input type="checkbox" checked={form.driverOnly} onChange={set('driverOnly')} /> Only rented with a driver</label>
            <label className="extra full" style={{ borderBottom: 0 }}><input type="checkbox" checked={form.hidden} onChange={set('hidden')} /> Hide from website <span className="note" style={{ marginLeft: 6 }}>— e.g. while the car is in service. Customers can&apos;t see or book it.</span></label>
          </div>

          {msg.err && <p className="err">{msg.err}</p>}
          {busy && <p className="note" style={{ marginTop: 10 }}>{busy}</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" disabled={!canSave || !!busy}>{isNew ? 'Add car to website' : 'Save changes'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setForm(null); setMsg({ ok: '', err: '' }); }} disabled={!!busy}>Cancel</button>
          </div>
        </form>
      )}

      <div className="adm-vsum">
        <div><span className="ic"><Car /></span><p><b>{cars.length}</b><small>Total vehicles · {types.length} categories</small></p></div>
        <div><span className="ic ok"><CheckCircle /></span><p><b>{counts.available}</b><small>Available now</small></p></div>
        <div><span className="ic"><Calendar /></span><p><b>{counts.booked}</b><small>Out on rent</small></p></div>
        <div><span className="ic"><Tag /></span><p><b className="num">{formatLKR(avg)}</b><small>Average per day</small>{prices.length > 0 && <small>{formatLKR(Math.min(...prices))} – {formatLKR(Math.max(...prices))}</small>}</p></div>
      </div>

      <div className="adm-card adm-panel">
        <div className="adm-toolbar">
          <label className="adm-search"><Search /><input placeholder="Search vehicles (e.g. Suzuki, Hybrid)…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <div className="adm-tool-right">
            <select className="adm-select" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
              <option value="all">All categories</option>
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select className="adm-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
              <option value="order">Sort: Display order</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
              <option value="popular">Most booked</option>
            </select>
            <div className="adm-seg" role="group" aria-label="View">
              <button className={view === 'table' ? 'on' : ''} onClick={() => changeView('table')} title="Table view" aria-label="Table view"><List /></button>
              <button className={view === 'grid' ? 'on' : ''} onClick={() => changeView('grid')} title="Grid view" aria-label="Grid view"><Grid /></button>
            </div>
            <ExportMenu onPdf={exportPdfReport} onCsv={exportCsv} disabled={!shown.length} />
            {!form && <button className="btn btn-primary btn-sm adm-add" onClick={add} disabled={!canSave}><Plus /> Add Vehicle</button>}
          </div>
        </div>
        <div className="adm-tabs adm-tabs-wrap">
          {[['all', 'All vehicles'], ['available', 'Available'], ['booked', 'On rent'], ['hidden', 'Hidden']].map(([k, label]) => (
            <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{label} <em>{counts[k]}</em></button>
          ))}
        </div>
        {msg.err && !form && <p className="err" style={{ margin: '0 0 12px' }}>{msg.err}</p>}

        {cars.length === 0 ? (
          <Empty>No vehicles yet. Click “Add Vehicle” to add your first car.</Empty>
        ) : shown.length === 0 ? (
          <Empty>No vehicles match these filters.</Empty>
        ) : view === 'table' ? (
          <div className="adm-table-wrap">
            <table className="adm-table adm-vtable">
              <thead><tr><th>Vehicle</th><th>Category</th><th>Price / day</th><th>Bookings</th><th>Status</th><th>Website</th><th className="r">Actions</th></tr></thead>
              <tbody>
                {shown.map((c) => {
                  const st = stateOf(c);
                  const k = statOf(c);
                  return (
                    <tr key={c.slug} className={`${form?.slug === c.slug && !isNew ? 'is-open' : ''} ${c.hidden ? 'is-hidden' : ''}`}>
                      <td>
                        <span className="adm-veh">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <span className="adm-thumb lg"><img src={c.images[0]} alt="" /></span>
                          <span>
                            <b>{c.name}</b>
                            <small className="adm-specs"><span><Seat /> {c.seats}</span><span><Gear /> {c.transmission === 'Automatic' ? 'Auto' : 'Manual'}</span><span><Fuel /> {c.fuel}</span></small>
                          </span>
                        </span>
                      </td>
                      <td><span className="adm-chip">{c.type}</span></td>
                      <td><span className="adm-price num">{formatLKR(c.daily)}</span><small className="adm-sub">{c.kmPerDay} km / day</small></td>
                      <td><b className="num">{k.bookings}</b> <span className="adm-muted">· {k.usage}% this month</span><small className="adm-sub num">{formatLKR(k.revenue)} earned</small></td>
                      <td>
                        {statusBadge(c)}
                        {st.state === 'available' && st.next && <small className="adm-sub">Next booking {niceDate(st.next, { weekday: false })}</small>}
                      </td>
                      <td>{websiteSwitch(c)}</td>
                      <td className="r"><div className="adm-actions">{actionButtons(c)}</div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="adm-vgrid">
            {shown.map((c) => {
              const st = stateOf(c);
              const k = statOf(c);
              return (
                <article key={c.slug} className={`adm-vcard ${c.hidden ? 'is-hidden' : ''}`}>
                  <button className="adm-vcard-img" onClick={() => setViewing(c)} aria-label={`View ${c.name}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.images[0]} alt="" />
                    <span className="tl">{statusBadge(c)}</span>
                    <span className="tr adm-chip">{c.type}</span>
                  </button>
                  <div className="adm-vcard-body">
                    <div className="adm-vcard-title">
                      <b>{c.name}</b>
                      {websiteSwitch(c)}
                    </div>
                    <small className="adm-specs"><span><Seat /> {c.seats} seats</span><span><Gear /> {c.transmission}</span><span><Fuel /> {c.fuel}</span></small>
                    <div className="adm-vcard-price">
                      <span><b className="num">{formatLKR(c.daily)}</b> / day</span>
                      <small>{c.kmPerDay} km/day</small>
                    </div>
                    <div className="adm-vcard-stats">
                      <div><small>Bookings</small><b className="num">{k.bookings}</b></div>
                      <div><small>Earned</small><b className="num">{formatLKR(k.revenue)}</b></div>
                      <div><small>This month</small><b className="num">{k.usage}%</b></div>
                    </div>
                    {st.state === 'available' && st.next && <small className="adm-sub">Next booking {niceDate(st.next)}</small>}
                    <div className="adm-vcard-actions">{actionButtons(c)}</div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <p className="adm-foot-note">Showing {shown.length} of {cars.length} vehicles · switch <b>Website</b> off to hide a car from customers (e.g. while in service).</p>
      </div>
      {deleting && <DeleteConfirm car={deleting} onCancel={() => setDeleting(null)} onDone={() => deleted(deleting)} />}
      {viewing && (
        <CarView
          car={viewing}
          st={stateOf(viewing)}
          canSave={canSave}
          onClose={() => setViewing(null)}
          onEdit={() => { const c = viewing; setViewing(null); edit(c); }}
          onDelete={() => remove(viewing)}
        />
      )}
    </>
  );
}

// Details window opened with the "View" button
function CarView({ car, st, canSave, onClose, onEdit, onDelete }) {
  const [img, setImg] = useState(0);
  const rows = [
    ['Daily rental price', `${formatLKR(car.daily)} / day`],
    ['Daily mileage limit', `${car.kmPerDay} km / day`],
    ['Extra km charge', `${formatLKR(car.extraKm)} / km`],
  ];
  return (
    <div className="adm-modal-bg" onClick={onClose}>
      <div className="adm-modal" role="dialog" aria-modal="true" aria-label={car.name} onClick={(e) => e.stopPropagation()}>
        <button className="adm-icon-btn adm-modal-x" onClick={onClose} aria-label="Close"><X /></button>
        <div className="adm-modal-grid">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <div className="adm-modal-photo"><img src={car.images[img] || car.images[0]} alt={car.name} /></div>
            {car.images.length > 1 && (
              <div className="adm-modal-thumbs">
                {car.images.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <button key={src + i} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={`Photo ${i + 1}`}><img src={src} alt="" /></button>
                ))}
              </div>
            )}
            {car.summary && <p className="adm-modal-summary">{car.summary}</p>}
          </div>
          <div>
            <div className="adm-modal-title">
              <h2>{car.name}{car.year > 0 && <span> {car.year}</span>}</h2>
              <div className="adm-modal-tags">
                <span className="adm-chip">{car.type}</span>
                <Badge status={st.state}>{st.state === 'booked' ? `Booked · back ${niceDate(st.until, { weekday: false })}` : undefined}</Badge>
                {car.driverOnly && <span className="adm-chip">With driver only</span>}
              </div>
              {st.state === 'available' && st.next && <small className="adm-sub">Next booking starts {niceDate(st.next)}</small>}
            </div>
            <div className="adm-modal-specs">
              <div><small>Seats</small><b>{car.seats}</b></div>
              <div><small>Gearbox</small><b>{car.transmission}</b></div>
              <div><small>Fuel</small><b>{car.fuel}</b></div>
              <div><small>Photos</small><b>{car.images.length}</b></div>
            </div>
            <ul className="adm-kv compact">
              {rows.map(([k, v]) => <li key={k}><span>{k}</span><b className="num">{v}</b></li>)}
            </ul>
            {car.features?.length > 0 && (
              <ul className="adm-modal-feats">{car.features.map((f) => <li key={f}><Check /> {f}</li>)}</ul>
            )}
          </div>
        </div>
        <div className="adm-modal-foot">
          {!car.hidden && <a className="btn btn-ghost btn-sm" href={`/fleet/${car.slug}`} target="_blank" rel="noreferrer">Open on website ↗</a>}
          <span style={{ flex: 1 }} />
          <button className="adm-act del" onClick={onDelete} disabled={!canSave}><Trash /> Delete</button>
          <button className="btn btn-primary btn-sm" onClick={onEdit} disabled={!canSave}><Pencil /> Edit vehicle</button>
        </div>
      </div>
    </div>
  );
}

// Password check before a car is deleted
function DeleteConfirm({ car, onCancel, onDone }) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const res = await fetch(`/api/cars?slug=${encodeURIComponent(car.slug)}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (res && res.ok) return onDone();
    setPassword('');
    setErr(res?.status === 401 ? 'Your login has expired. Please log in again.' : data.error || 'Could not delete. Please try again.');
  }

  return (
    <div className="adm-modal-bg" onClick={onCancel}>
      <form className="adm-modal sm adm-del" role="alertdialog" aria-modal="true" aria-labelledby="del-title" onSubmit={submit} onClick={(e) => e.stopPropagation()}>
        <span className="adm-del-icon"><Trash /></span>
        <h2 id="del-title">Delete {car.name}?</h2>
        <p>This car will be removed from the website and the admin panel. <b>This cannot be undone.</b></p>
        <div className="adm-del-car">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={car.images[0]} alt="" />
          <span><b>{car.name}</b><small className="adm-sub">{car.type} · {formatLKR(car.daily)} / day</small></span>
        </div>
        <label className="lbl" htmlFor="del-pw"><Lock /> Enter the admin password to confirm</label>
        <div className="adm-del-pw">
          <input id="del-pw" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Admin password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff /> : <Eye />}</button>
        </div>
        {err && <p className="err">{err}</p>}
        <div className="adm-del-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn btn-sm adm-del-btn" disabled={busy || !password}><Trash /> {busy ? 'Checking…' : 'Delete permanently'}</button>
        </div>
      </form>
    </div>
  );
}
