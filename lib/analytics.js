// Google Analytics events. Never pass a customer's name, phone, email, notes or booking reference here.
export function track(name, params = {}) {
  if (typeof window !== 'undefined' && window.gtag) window.gtag('event', name, params);
}
