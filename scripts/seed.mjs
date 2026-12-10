// One-time setup: uploads the car photos in public/cars to Cloudinary and saves
// the built-in car list (lib/cars.js) into MongoDB.
//
//   npm run seed            (reads .env.local)
//
// Safe to run again: cars are matched by slug and photos are overwritten, not duplicated.
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoClient } from 'mongodb';
import { v2 as cloudinary } from 'cloudinary';
import { cars } from '../lib/cars.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { MONGODB_URI, MONGODB_DB = 'shan_rent_a_car', CLOUDINARY_URL, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_FOLDER = 'shan-rent-a-car/cars' } = process.env;

if (!MONGODB_URI) { console.error('✗ MONGODB_URI is missing in .env.local'); process.exit(1); }
const useCloudinary = Boolean(CLOUDINARY_URL || (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET));
if (useCloudinary && !CLOUDINARY_URL) cloudinary.config({ cloud_name: CLOUDINARY_CLOUD_NAME, api_key: CLOUDINARY_API_KEY, api_secret: CLOUDINARY_API_SECRET, secure: true });
if (!useCloudinary) console.log('! Cloudinary keys not found — cars will keep using the local /cars photos.');

const client = new MongoClient(MONGODB_URI);
await client.connect();
const db = client.db(MONGODB_DB);
const col = db.collection('cars');
await col.createIndex({ slug: 1 }, { unique: true });
await db.collection('bookings').createIndex({ car: 1, from: 1, to: 1 });
await db.collection('bookings').createIndex({ id: 1 }, { unique: true });
await db.collection('enquiries').createIndex({ id: 1 }, { unique: true });

let order = 10;
for (const car of cars) {
  const images = [];
  for (const img of car.images) {
    if (useCloudinary && img.startsWith('/')) {
      const file = path.join(root, 'public', img);
      const publicId = path.basename(img).replace(/\.[^.]+$/, '');
      const res = await cloudinary.uploader.upload(file, { folder: CLOUDINARY_FOLDER, public_id: publicId, overwrite: true, transformation: [{ width: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }] });
      images.push(res.secure_url);
    } else {
      images.push(img);
    }
  }
  const doc = { ...car, images, order };
  delete doc.ac;
  await col.updateOne({ slug: car.slug }, { $set: doc }, { upsert: true });
  console.log(`✓ ${car.name.padEnd(22)} ${images.length} photo(s)${useCloudinary ? ' → Cloudinary' : ''}`);
  order += 10;
}
console.log(`\nDone: ${cars.length} cars saved to MongoDB database "${MONGODB_DB}".`);
await client.close();
