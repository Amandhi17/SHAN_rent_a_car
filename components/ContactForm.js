'use client';
import { useState } from 'react';
import { enquiryMessage, openWhatsApp } from '@/lib/whatsapp';
import { phoneDigits, isValidPhone, PHONE_RULE } from '@/lib/phone';
import { WhatsApp } from './Icons';

export default function ContactForm() {
  const [f, setF] = useState({ name: '', phone: '', message: '' });
  const [st, setSt] = useState({ s: 'idle', e: '' });
  const set = (k) => (e) => setF({ ...f, [k]: k === 'phone' ? phoneDigits(e.target.value) : e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (!isValidPhone(f.phone)) return setSt({ s: 'idle', e: PHONE_RULE });
    setSt({ s: 'sending', e: '' });
    try {
      const res = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      if (res.status === 400) {
        const data = await res.json().catch(() => ({}));
        return setSt({ s: 'idle', e: data.error || 'Please fill in all fields.' });
      }
    } catch {
      // saving failed — the message still goes out on WhatsApp
    }
    openWhatsApp(enquiryMessage(f));
    setSt({ s: 'done', e: '' });
  }

  if (st.s === 'done') {
    return <div className="panel"><h3>Thanks, {f.name.split(' ')[0]}.</h3><p className="note" style={{ fontSize: 15 }}>WhatsApp has opened with your message — press Send and we&apos;ll reply on {f.phone} shortly.</p></div>;
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3>Send us a message</h3>
      <div className="form-grid">
        <div><label className="lbl" htmlFor="c-name">Name</label><input id="c-name" className="input" value={f.name} onChange={set('name')} required /></div>
        <div><label className="lbl" htmlFor="c-phone">Phone / WhatsApp</label><input id="c-phone" className="input" type="tel" inputMode="numeric" pattern="0[0-9]{9}" title="10-digit phone number, e.g. 0712345678" placeholder="07XXXXXXXX" value={f.phone} onChange={set('phone')} required /></div>
        <div className="full"><label className="lbl" htmlFor="c-msg">Message</label><textarea id="c-msg" className="input" rows={5} placeholder="Where are you going, for how many days and how many people?" value={f.message} onChange={set('message')} required /></div>
      </div>
      <button className="btn btn-wa" style={{ marginTop: 16 }} disabled={st.s === 'sending'}>{st.s === 'sending' ? 'Sending…' : <><WhatsApp size={18} /> Send on WhatsApp</>}</button>
      {st.e && <p className="err">{st.e}</p>}
    </form>
  );
}
