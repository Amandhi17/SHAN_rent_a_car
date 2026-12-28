// Business details — change these in one place and the whole site updates.
export const site = {
  name: 'Shan',
  fullName: 'Shan Rent a Car',
  tagline: 'Self-drive & chauffeur cars across Sri Lanka',
  phone: '076 993 5534',
  phoneIntl: '94769935534', // used for tel: (call) links
  whatsapp: '076 993 5534', // WhatsApp number customers message (same as the phone)
  whatsappIntl: '94769935534', // used for WhatsApp (wa.me) links
  adminPhone: '076 993 5534', // admin login number (ADMIN_PHONES overrides it)
  email: 'shanrent980@gmail.com',
  resetEmail: 'amandhisiriwardena66@gmail.com', // "Forgot password?" link goes here (ADMIN_EMAIL overrides it)
  address: 'Colombo Road, Wahera, Kurunegala, Sri Lanka',
  mapUrl: 'https://maps.app.goo.gl/SiwL1oEgFxFgRRRA6', // Google Maps pin of the office (links in messages and on the site)
  mapQuery: 'Shan Rent A Car, 369 Ambepussa - Kurunegala - Trincomalee Hwy, Kurunegala', // the map shown on the Contact page
  hours: 'Open 24 hours, 7 days a week', // shown in the footer, contact page and Google data; '' hides it
  airportNote: 'Self-drive & with-driver car hire from Kurunegala',
  gaId: 'G-KVXS0GLJ33', // Google Analytics measurement ID; '' turns analytics off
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
