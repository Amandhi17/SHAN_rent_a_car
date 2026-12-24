// Saves bookings and contact messages.
// - With MONGODB_URI set: stored in MongoDB (collection "bookings").
// - Without it: falls back to JSON files in /data, so local demos still work.
import { promises as fs } from 'fs';
import path from 'path';
import { dbEnabled, getDb } from './db';
import { refreshSite } from './refresh';

const dir = path.join(process.cwd(), 'data');

async function readFile(name) {
  try {
    return JSON.parse(await fs.readFile(path.join(dir, name + '.json'), 'utf8'));
  } catch {
    return [];
  }
}

async function writeFile(name, rows) {
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name + '.json'), JSON.stringify(rows, null, 2));
}

export async function list(name) {
  if (dbEnabled) {
    const db = await getDb();
    return db.collection(name).find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).limit(500).toArray();
  }
  return readFile(name);
}

async function addRows(name, row) {
  if (dbEnabled) {
    const db = await getDb();
    await db.collection(name).insertOne({ ...row });
    return row;
  }
  const rows = await readFile(name);
  rows.unshift(row);
  await writeFile(name, rows);
  return row;
}

async function updateRows(name, id, patch) {
  if (dbEnabled) {
    const db = await getDb();
    const res = await db.collection(name).findOneAndUpdate({ id }, { $set: patch }, { returnDocument: 'after', projection: { _id: 0 } });
    return res || null;
  }
  const rows = await readFile(name);
  const i = rows.findIndex((r) => r.id === id);
  if (i === -1) return null;
  rows[i] = { ...rows[i], ...patch };
  await writeFile(name, rows);
  return rows[i];
}

// Confirmed bookings for one car — these dates are blocked (see lib/availability.js).
// Pending requests don't block; returned (completed) and cancelled bookings free the car.
export async function activeBookingsForCar(car) {
  if (dbEnabled) {
    const db = await getDb();
    return db.collection('bookings').find({ car, status: 'confirmed' }, { projection: { _id: 0, id: 1, from: 1, to: 1 } }).toArray();
  }
  return (await readFile('bookings')).filter((b) => b.car === car && b.status === 'confirmed');
}

// Every row of a collection (no 500 limit) — used for expenses and reports.
export async function listAll(name) {
  if (dbEnabled) {
    const db = await getDb();
    return db.collection(name).find({}, { projection: { _id: 0 } }).sort({ date: -1, createdAt: -1 }).toArray();
  }
  return readFile(name);
}

async function removeRows(name, id) {
  if (dbEnabled) {
    const db = await getDb();
    return (await db.collection(name).deleteOne({ id })).deletedCount > 0;
  }
  const rows = await readFile(name);
  const left = rows.filter((r) => r.id !== id);
  if (left.length === rows.length) return false;
  await writeFile(name, left);
  return true;
}

// Deletes every row of a collection (Settings → Clear test data). Returns how many were deleted.
async function clearAllRows(name) {
  if (dbEnabled) {
    const db = await getDb();
    return (await db.collection(name).deleteMany({})).deletedCount;
  }
  const n = (await readFile(name)).length;
  await writeFile(name, []);
  return n;
}

// Bookings decide which cars show as free on the website, so changing them refreshes the cached pages.
const after = (name, value) => { if (name === 'bookings') refreshSite(); return value; };
export const add = async (name, row) => after(name, await addRows(name, row));
export const update = async (name, id, patch) => after(name, await updateRows(name, id, patch));
export const remove = async (name, id) => after(name, await removeRows(name, id));
export const clearAll = async (name) => after(name, await clearAllRows(name));
