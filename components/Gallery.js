'use client';
import Image from 'next/image';
import { useState } from 'react';

const Prev = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>);
const Next = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>);

// Car photos: big photo with arrows, and thumbnails on the side when there is more than one.
// Landscape photos fill the frame; portrait (phone) photos are shown whole over a blurred copy.
export default function Gallery({ images, alt }) {
  const [i, setI] = useState(0);
  const [tall, setTall] = useState({});
  const many = images.length > 1;
  const go = (d) => setI((n) => (n + d + images.length) % images.length);
  const src = images[i];

  return (
    <div className={`gal${many ? ' many' : ''}`}>
      <div className={`gallery-main${tall[src] ? ' tall' : ''}`}>
        <Image src={src} alt="" aria-hidden="true" fill sizes="200px" className="gallery-blur" />
        <Image
          src={src}
          alt={many ? `${alt} – photo ${i + 1}` : alt}
          fill
          priority
          quality={90}
          sizes="(max-width: 1024px) 100vw, 640px"
          className="gallery-photo"
          onLoad={(e) => { const im = e.currentTarget; setTall((t) => ({ ...t, [src]: im.naturalHeight > im.naturalWidth * 0.9 })); }}
        />
        {many && (
          <>
            <button type="button" className="gal-arrow prev" onClick={() => go(-1)} aria-label="Previous photo"><Prev /></button>
            <button type="button" className="gal-arrow next" onClick={() => go(1)} aria-label="Next photo"><Next /></button>
            <span className="gal-count num">{i + 1} / {images.length}</span>
          </>
        )}
      </div>
      {many && (
        <div className="gal-thumbs">
          {images.map((s, n) => (
            <button type="button" key={s} className={`gal-thumb${n === i ? ' on' : ''}`} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`}>
              <Image src={s} alt="" fill sizes="160px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
