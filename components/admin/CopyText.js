'use client';
import { useState } from 'react';
import { Check } from '../Icons';

// Small "copy" button next to a value (phone, email, address…)
export default function CopyText({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      /* clipboard blocked — nothing to do */
    }
  }
  return (
    <button type="button" className={`adm-copy ${done ? 'done' : ''}`} onClick={copy} title={done ? 'Copied' : label} aria-label={done ? 'Copied' : `${label}: ${text}`}>
      {done ? <Check /> : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
        </svg>
      )}
    </button>
  );
}
