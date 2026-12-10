# Shan Rent a Car (demo)

Next.js 15 website for a car rental business in Sri Lanka. Prices in LKR, no online payment (customers pay at pick-up).
Data is stored in **MongoDB** and car photos on **Cloudinary**.

## Run it

```
npm install
npm run dev                  # development, http://localhost:3000
npm run build && npm start   # production
```

## Connect MongoDB + Cloudinary

1. **MongoDB Atlas** (free M0 cluster) → create a database user → *Network Access*: allow `0.0.0.0/0` (needed for Netlify) → *Connect → Drivers* → copy the connection string.
2. **Cloudinary** (free plan) → *Dashboard* → copy Cloud name, API key and API secret.
3. Copy `.env.example` to **`.env.local`** and fill in the values (this file is git-ignored — never commit it).
4. Upload the existing car photos to Cloudinary and save the cars in MongoDB (run once):
   ```
   npm run seed
   ```
5. `npm run build && npm start` — bookings, messages and cars now come from MongoDB.
6. On Netlify: *Site configuration → Environment variables* → add the same keys as in `.env.local`, then redeploy.

Without these keys the site still runs: it uses the built-in car list (`lib/cars.js`) and saves bookings to `data/*.json` (local only).

## Pages

| Page | What it does |
|---|---|
| `/` | Home: search bar, car types, popular cars, chauffeur service, FAQ |
| `/fleet` | All cars with filters (type, gearbox, seats, max price, search, sort) |
| `/fleet/[car]` | Car details, photos, rates table, live price calculator and booking form |
| `/book` | Full booking page: choose car, dates, extras, details |
| `/contact` | Contact details, map and a message form (opens WhatsApp) |
| `/admin/login` | Staff login: phone number (`ADMIN_PHONES`) + password (`ADMIN_KEY`) |
| `/admin` | Staff: add / edit / remove cars, upload photos to Cloudinary |

## Where things live

- Database connection → `lib/db.js` · bookings & messages → `lib/store.js` · cars → `lib/carsRepo.js`
- Cloudinary upload → `lib/cloudinary.js`, `app/api/upload/route.js`
- Business name, phone, address, hours, extras → `lib/site.js`
- Built-in car list (used for the seed and when no database is set) → `lib/cars.js`
- Discounts (7+ days 10%, 30+ days 20%) → `lib/pricing.js`

## Before going live

- Phone, address and email are still **placeholders** — update `lib/site.js`.
- Car photos are stock photos — replace them with Shan's own cars from `/admin/cars`.
- Set a strong `ADMIN_KEY` and the staff phone numbers in `ADMIN_PHONES` (comma-separated).
- **Forgot password:** set `SMTP_USER` and `SMTP_PASS` (a Gmail App Password) so the reset code can be emailed. After a reset the new password is saved (hashed) in the database and `ADMIN_KEY` is no longer accepted. Without email set up, `npm run dev` prints the code in the terminal for testing.
- Every booking is also sent to WhatsApp, so the shop gets it even if the database is down.
- A payment gateway (PayHere etc.) can be added later on the booking step.
