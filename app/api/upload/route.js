import { NextResponse } from 'next/server';
import { isLoggedIn } from '@/lib/auth';
import { cloudinaryEnabled, uploadBuffer } from '@/lib/cloudinary';

export const runtime = 'nodejs';

const MAX = 8 * 1024 * 1024; // 8 MB
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

// Admin only: upload one car photo to Cloudinary, returns { url }.
export async function POST(req) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  if (!cloudinaryEnabled) return NextResponse.json({ error: 'Cloudinary is not set up. Add the CLOUDINARY_* keys to your environment.' }, { status: 503 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return NextResponse.json({ error: 'No file received.' }, { status: 400 });
  if (!TYPES.includes(file.type)) return NextResponse.json({ error: 'Please upload a JPG, PNG or WebP image.' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: 'Image must be smaller than 8 MB.' }, { status: 400 });

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const base = String(form.get('name') || 'car').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    const url = await uploadBuffer(buf, `${base}-${Date.now().toString(36)}`);
    return NextResponse.json({ url });
  } catch (e) {
    console.error('Cloudinary upload failed:', e.message);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 502 });
  }
}
