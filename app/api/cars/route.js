import { NextResponse } from 'next/server';
import { isLoggedIn, checkPassword } from '@/lib/auth';
import { dbEnabled } from '@/lib/db';
import { getCars, getCar, saveCar, deleteCar } from '@/lib/carsRepo';

// Public: list cars.
export async function GET() {
  return NextResponse.json({ cars: await getCars() });
}

async function guard() {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  if (!dbEnabled) return NextResponse.json({ error: 'Database is not connected. Add MONGODB_URI to your environment.' }, { status: 503 });
  return null;
}

// Admin: create or update a car (matched by slug).
export async function POST(req) {
  const denied = await guard();
  if (denied) return denied;
  try {
    const body = await req.json();
    if (body.create && (await getCar(String(body.slug || ''), { includeHidden: true }))) {
      return NextResponse.json({ error: 'A car with this name already exists. Please use a different name.' }, { status: 409 });
    }
    const car = await saveCar(body);
    return NextResponse.json({ car });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

// Wrong-password brake for deleting (per server instance)
const deleteFails = new Map();

// Admin: delete a car — DELETE /api/cars?slug=...  body: { password }
// Deleting needs the admin password again, even when logged in.
export async function DELETE(req) {
  const denied = await guard();
  if (denied) return denied;
  const slug = new URL(req.url).searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Missing slug' }, { status: 400 });

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const f = deleteFails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return NextResponse.json({ error: 'Too many wrong passwords. Please wait a minute and try again.' }, { status: 429 });

  const { password } = await req.json().catch(() => ({}));
  if (!(await checkPassword(password))) {
    f.n += 1;
    if (f.n >= 5) { f.n = 0; f.until = Date.now() + 60_000; }
    deleteFails.set(ip, f);
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'Wrong password. The car was not deleted.' }, { status: 403 });
  }
  deleteFails.delete(ip);

  await deleteCar(slug);
  return NextResponse.json({ ok: true });
}
