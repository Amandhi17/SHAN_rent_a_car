// Customer email (optional field): empty is fine, otherwise name@domain.tld
// (safe to use in the browser and on the server)
export const EMAIL_RULE = 'Please enter a valid email address (e.g. name@gmail.com).';
export const EMAIL_PATTERN = '[^\\s@]+@[^\\s@]+\\.[A-Za-z]{2,}';
const EMAIL_RE = new RegExp(`^${EMAIL_PATTERN}$`);
export const cleanEmail = (input) => String(input || '').trim().toLowerCase();
export const isValidEmail = (input) => {
  const e = cleanEmail(input);
  return e === '' || (e.length <= 120 && EMAIL_RE.test(e));
};

// Customer's city / town (optional): one short line, extra spaces removed.
export const cleanCity = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
