'use client';
import { useEffect, useRef, useState } from 'react';
import { googleReviews } from '@/lib/reviews';

const G = () => (
  <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

const Stars = ({ n = 5, size = 16 }) => (
  <span className="gr-stars" aria-label={`${n} out of 5 stars`}>
    {Array.from({ length: 5 }, (_, i) => (
      <svg key={i} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className={i < Math.round(n) ? 'on' : ''}>
        <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
      </svg>
    ))}
  </span>
);

// The reviewer's Google photo over their first letter (the letter shows if the photo can't load).
function Avatar({ name, photo }) {
  const [broken, setBroken] = useState(!photo);
  const img = useRef(null);
  // a photo that failed before the page became interactive
  useEffect(() => { const el = img.current; if (el && el.complete && !el.naturalWidth) setBroken(true); }, []);
  return (
    <span className="gr-ava" aria-hidden="true">
      {(name || '?').trim()[0].toUpperCase()}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {!broken && <img ref={img} src={photo} alt="" width="44" height="44" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />}
    </span>
  );
}

function Card({ r }) {
  const [open, setOpen] = useState(false);
  const long = r.text.length > 240;
  return (
    <article className="gr-card">
      <header>
        <Avatar name={r.name} photo={r.photo} />
        <div className="gr-who">
          <b>{r.name}</b>
          <small>{r.meta ? `${r.meta} · ` : ''}{r.date}</small>
        </div>
        <Stars n={r.stars} size={15} />
      </header>
      <p className={`gr-text${long && !open ? ' clamp' : ''}`}>{r.text}</p>
      {long && <button type="button" className="gr-more" onClick={() => setOpen((v) => !v)}>{open ? 'Show less' : 'Read more'}</button>}
      <footer><G /> Posted on Google</footer>
    </article>
  );
}

// "What our customers say": Google rating, review cards and links to Google.
export default function GoogleReviews() {
  const g = googleReviews;
  return (
    <section className="section gr" id="reviews">
      <div className="wrap">
        <div className="gr-head">
          <p className="eyebrow">Google reviews</p>
          <h2 className="h2">What our customers say</h2>
        </div>

        <div className="gr-summary">
          <div className="gr-score num"><b>{g.rating.toFixed(1)}</b><Stars n={g.rating} size={13} /></div>
          <div className="gr-sum-txt">
            <b>Shan Rent A Car, Kurunegala</b>
            <span><Stars n={g.rating} size={17} /> Based on {g.count} Google reviews</span>
            <small><G /> Powered by Google</small>
          </div>
          <div className="gr-btns">
            <a className="btn btn-primary" href={g.writeUrl} target="_blank" rel="noreferrer">Review us on Google</a>
            <a className="btn btn-outline" href={g.allUrl} target="_blank" rel="noreferrer">See all reviews</a>
          </div>
        </div>

        <div className="gr-grid">
          {g.reviews.map((r) => <Card key={r.name} r={r} />)}
        </div>
      </div>
    </section>
  );
}
