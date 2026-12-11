'use client';
import Image from 'next/image';
import { useState } from 'react';

export default function Gallery({ images, alt }) {
  const [i, setI] = useState(0);
  return (
    <div>
      {/* the whole photo is shown (contain) over a blurred copy, so portrait photos aren't cut */}
      <div className="gallery-main">
        <Image src={images[i]} alt="" aria-hidden="true" fill sizes="200px" className="gallery-blur" />
        <Image src={images[i]} alt={images.length > 1 ? `${alt} – photo ${i + 1}` : alt} fill priority quality={90} sizes="(max-width: 1024px) 100vw, 780px" className="gallery-photo" />
      </div>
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
