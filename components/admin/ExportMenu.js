'use client';
import { useEffect, useRef, useState } from 'react';
import { Download, Chevron } from '../Icons';

// "Export" button with a small menu: PDF report (main) or CSV for Excel.
export default function ExportMenu({ onPdf, onCsv, disabled }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  async function pdf() {
    setOpen(false);
    setErr('');
    setBusy(true);
    try {
      await onPdf();
    } catch {
      setErr('Could not make the PDF. Please try again.');
    }
    setBusy(false);
  }

  return (
    <div className="adm-export" ref={box}>
      <button className="adm-act" onClick={() => setOpen((o) => !o)} disabled={disabled || busy} aria-haspopup="menu" aria-expanded={open}>
        {busy ? <span className="adm-spin" aria-hidden="true" /> : <Download />} {busy ? 'Preparing PDF…' : 'Export'} {!busy && <Chevron className="adm-export-caret" />}
      </button>
      {open && (
        <div className="adm-export-menu" role="menu">
          <button role="menuitem" onClick={pdf}>
            <span className="ic pdf">PDF</span>
            <span><b>PDF report</b><small>Branded report, ready to print or share</small></span>
          </button>
          <button role="menuitem" onClick={() => { setOpen(false); onCsv(); }}>
            <span className="ic csv">CSV</span>
            <span><b>Excel (CSV)</b><small>Raw data to open in Excel</small></span>
          </button>
        </div>
      )}
      {err && <span className="adm-export-err" role="alert">{err}</span>}
    </div>
  );
}
