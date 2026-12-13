// Default rates for extra charges (driver per day, late return per hour), set on the Pricing
// page. Saved in MongoDB ("settings" collection), or data/rates.json without a database.
import { promises as fs } from 'fs';
import path from 'path';
import { dbEnabled, getDb } from './db';
import { DEFAULT_RATES } from './charges';

const DOC = 'charge-rates';
const file = path.join(process.cwd(), 'data', 'rates.json');
const tidy = (r = {}) => ({
  driverDaily: Math.max(0, Math.round(Number(r.driverDaily ?? DEFAULT_RATES.driverDaily) || 0)),
  lateHourly: Math.max(0, Math.round(Number(r.lateHourly ?? DEFAULT_RATES.lateHourly) || 0)),
});

export async function getRates() {
  try {
    if (dbEnabled) {
      const db = await getDb();
      return tidy((await db.collection('settings').findOne({ _id: DOC }, { projection: { _id: 0 } })) || {});
    }
    return tidy(JSON.parse(await fs.readFile(file, 'utf8')));
  } catch {
    return tidy();
  }
}

export async function saveRates(r) {
  const rates = tidy(r);
  if (dbEnabled) {
    const db = await getDb();
    await db.collection('settings').updateOne({ _id: DOC }, { $set: rates }, { upsert: true });
  } else {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(rates, null, 2));
  }
  return rates;
}
