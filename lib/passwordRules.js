// Password strength + rules shown under "new password" boxes (client and server safe).
export function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) s++;
  if (pw.length >= 12) s++;
  if (/[^A-Za-z0-9]/.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) s++;
  return s;
}
export const LEVELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
export const passwordRules = (pw, pw2) => [
  [pw.length >= 8, 'At least 8 characters'],
  [/[A-Za-z]/.test(pw) && /\d/.test(pw), 'Letters and numbers'],
  [pw.length > 0 && pw === pw2, 'Both passwords match'],
];

// recovery key: keep only letters/numbers, add the dashes as you type → SHAN-XXXX-XXXX-XXXX-XXXX
export function formatKey(v) {
  const raw = String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^SHAN/, '').slice(0, 16);
  return raw ? `SHAN-${raw.match(/.{1,4}/g).join('-')}` : '';
}

// save the key as a small text file
export function downloadKey(key, siteName) {
  const when = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Colombo', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  const text = `${siteName} — Admin recovery key\r\n\r\n    ${key}\r\n\r\nCreated: ${when}\r\n\r\nKeep this somewhere safe (not on the shop computer's desktop).\r\nIf you forget the admin password: Admin login → Forgot password? → enter the phone number and this key.\r\nThe key works once. After using it you get a new key.\r\n`;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'shan-admin-recovery-key.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
