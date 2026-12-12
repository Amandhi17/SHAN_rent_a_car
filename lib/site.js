// Business details — change these in one place and the whole site updates.
export const site = {
  name: 'Shan',
  fullName: 'Shan Rent a Car',
  tagline: 'Self-drive & chauffeur cars across Sri Lanka',
  phone: '071 625 9621',
  phoneIntl: '94716259621', // used for tel: and WhatsApp links
  adminPhone: '076 993 5534', // admin login number (ADMIN_PHONES overrides it)
  email: 'shanrent980@gmail.com',
  resetEmail: 'amandhisiriwardena66@gmail.com', // "Forgot password?" link goes here (ADMIN_EMAIL overrides it)
  address: '369 Ambepussa - Kurunegala - Trincomalee Hwy, Kurunegala, Sri Lanka',
  mapQuery: '369 Ambepussa Kurunegala Trincomalee Hwy, Kurunegala, Sri Lanka',
  hours: '', // opening hours, e.g. 'Open daily · 7:00 AM – 9:00 PM' — left empty (hidden) until Shan confirms them
  airportNote: 'Self-drive & with-driver car hire from Kurunegala',
  social: {
    facebook: 'https://www.facebook.com/rentacar.shan',
    instagram: 'https://www.instagram.com/shan_rent',
    tiktok: 'https://www.tiktok.com/@shan09608',
  },
};

// Extras are no longer offered. This list only names extras on old bookings in the admin.
export const extrasList = [
  { id: 'driver', label: 'Professional driver' },
  { id: 'childSeat', label: 'Child seat' },
  { id: 'airport', label: 'Airport delivery & collection' },
  { id: 'router', label: 'Pocket Wi-Fi router' },
];
