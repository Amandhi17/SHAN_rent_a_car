// MongoDB connection, reused across requests (and hot reloads in dev).
// Set MONGODB_URI (and optionally MONGODB_DB) in .env.local / Netlify env vars.
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'shan_rent_a_car';

export const dbEnabled = Boolean(uri);

// Give up quickly when the database can't be reached (the default wait is 30 seconds),
// so pages fall back fast instead of hanging.
const OPTIONS = { maxPoolSize: 5, serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000 };
const RETRY_AFTER = 30_000; // after a failed connect, wait this long before trying again

const g = globalThis;
g.__mongo ||= { promise: null, failedAt: 0 };

export async function getDb() {
  if (!uri) throw new Error('MONGODB_URI is not set');
  const m = g.__mongo;
  if (!m.promise) {
    if (Date.now() - m.failedAt < RETRY_AFTER) throw new Error('Database not reachable (will retry shortly)');
    m.promise = new MongoClient(uri, OPTIONS).connect().catch((e) => {
      m.promise = null;
      m.failedAt = Date.now();
      throw e;
    });
  }
  const client = await m.promise;
  return client.db(dbName);
}

// Start connecting early (e.g. while the admin types the password). Never throws.
export function warmDb() {
  if (dbEnabled) getDb().catch(() => {});
}
