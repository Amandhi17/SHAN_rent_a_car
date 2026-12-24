// Server-only: the car list.
// - With MONGODB_URI set: cars come from the "cars" collection (editable in /admin/cars).
//   (Run `npm run seed` once to load the starting list into the database.)
// - Without it: the built-in list from lib/cars.js.
import { cars as builtIn } from './cars';
import { dbEnabled, getDb } from './db';
import { refreshSite } from './refresh';

// The first photos were copied to Cloudinary by scripts/seed.mjs under their own file names
// (e.g. .../shan-rent-a-car/cars/toyota-aqua.jpg). Those copies still have the old plate covers,
// so they are served from the cleaned files in public/cars instead. Photos uploaded in the admin
// get a time stamp in the name and are left alone.
const localPhotos = new Set(builtIn.flatMap((c) => c.images || []).filter((u) => u.startsWith('/cars/')).map((u) => u.slice(6).replace(/\.[^.]+$/, '')));
const cleanPhoto = (u) => {
  const m = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?[^?]*\/cars\/([a-z0-9-]+)\.(?:jpe?g|png|webp)$/i.exec(u);
  return m && localPhotos.has(m[1]) ? `/cars/${m[1]}.jpg` : u;
};

const FIELDS = ['slug', 'name', 'year', 'type', 'seats', 'bags', 'transmission', 'fuel', 'daily', 'kmPerDay', 'extraKm', 'deposit', 'driverOnly', 'images', 'summary', 'features', 'order', 'hidden'];

export function normalizeCar(input) {
  const c = {};
  for (const k of FIELDS) if (input[k] !== undefined) c[k] = input[k];
  const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
  return {
    ...c,
    slug: String(c.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/(^-|-$)/g, ''),
    name: String(c.name || '').trim().slice(0, 80),
    year: num(c.year, 0),
    type: String(c.type || 'Hatchback').trim().slice(0, 30),
    seats: num(c.seats, 5),
    bags: num(c.bags, 0),
    transmission: c.transmission === 'Manual' ? 'Manual' : 'Automatic',
    fuel: String(c.fuel || 'Petrol').trim().slice(0, 30),
    daily: num(c.daily),
    kmPerDay: num(c.kmPerDay, 200),
    extraKm: num(c.extraKm, 50),
    deposit: num(c.deposit),
    driverOnly: Boolean(c.driverOnly),
    images: (Array.isArray(c.images) ? c.images : []).map(String).filter((u) => /^(https:\/\/res\.cloudinary\.com\/|\/cars\/)/.test(u)).map(cleanPhoto).slice(0, 15),
    summary: String(c.summary || '').trim().slice(0, 600),
    features: (Array.isArray(c.features) ? c.features : String(c.features || '').split(',')).map((f) => String(f).trim()).filter(Boolean),
    order: num(c.order, 100),
    hidden: Boolean(c.hidden), // hidden = not shown on the website (e.g. in service)
  };
}

// Cars added to lib/cars.js after the database was set up. Each one is copied into the
// database once (if it isn't there yet). After that the admin owns it: edit or delete it
// in /admin/cars and it won't come back.
const NEW_CARS = ['honda-vezel-rs', 'toyota-axio'];

export async function addNewCars(db) {
  const settings = db.collection('settings');
  const done = (await settings.findOne({ _id: 'added-cars' }))?.slugs || [];
  const todo = NEW_CARS.filter((s) => !done.includes(s));
  if (!todo.length) return [];
  const cars = db.collection('cars');
  if (!(await cars.countDocuments({}))) return []; // empty database: `npm run seed` loads everything
  const have = new Set((await cars.find({ slug: { $in: todo } }, { projection: { slug: 1 } }).toArray()).map((c) => c.slug));
  const added = [];
  for (const slug of todo) {
    const car = builtIn.find((c) => c.slug === slug);
    if (!car || have.has(slug)) continue;
    await cars.updateOne({ slug }, { $setOnInsert: normalizeCar(car) }, { upsert: true });
    added.push(slug);
  }
  await settings.updateOne({ _id: 'added-cars' }, { $addToSet: { slugs: { $each: todo } } }, { upsert: true });
  return added;
}

let newCarsCheck = null; // runs once per server start

// Cars marked "hidden" in the admin are left out unless includeHidden is set.
export async function getCars({ includeHidden = false } = {}) {
  if (!dbEnabled) return builtIn;
  try {
    const db = await getDb();
    newCarsCheck ||= addNewCars(db)
      .then((added) => added.length && console.log('Added new cars to the database:', added.join(', ')))
      .catch((e) => { newCarsCheck = null; console.error('Could not add new cars:', e.message); });
    await newCarsCheck;
    const rows = (await db.collection('cars').find({}, { projection: { _id: 0 } }).sort({ order: 1, daily: 1 }).toArray())
      .map((c) => (Array.isArray(c.images) ? { ...c, images: c.images.map(cleanPhoto) } : c));
    return includeHidden ? rows : rows.filter((c) => !c.hidden);
  } catch (e) {
    console.error('Could not load cars from MongoDB, using built-in list:', e.message);
    return builtIn;
  }
}

export async function getCar(slug, opts) {
  return (await getCars(opts)).find((c) => c.slug === slug);
}

export async function saveCar(input) {
  const car = normalizeCar(input);
  if (!car.slug || !car.name || !car.daily) throw new Error('Name, slug and daily price are required.');
  const db = await getDb();
  await db.collection('cars').updateOne({ slug: car.slug }, { $set: car }, { upsert: true });
  refreshSite();
  return car;
}

export async function deleteCar(slug) {
  const db = await getDb();
  await db.collection('cars').deleteOne({ slug });
  refreshSite();
}
