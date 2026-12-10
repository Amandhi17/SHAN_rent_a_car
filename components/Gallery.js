'use client';
import Image from 'next/image';
import { useState } from 'react';

export default function Gallery({ images, alt }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="gallery-main"><Image src={images[i]} alt={images.length > 1 ? `${alt} – photo ${i + 1}` : alt} fill priority sizes="(max-width: 1024px) 100vw, 760px" /></div>
      {images.length > 1 && (
        <div className="thumbs">
          {images.map((src, n) => (
            <button key={src} className={`thumb ${n === i ? 'on' : ''}`} onClick={() => setI(n)} aria-label={`Photo ${n + 1}`}>
              <Image src={src} alt={`${alt} – photo ${n + 1}`} fill sizes="110px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
