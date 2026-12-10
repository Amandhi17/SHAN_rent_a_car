// Server-only Cloudinary helper.
// Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET
// (or a single CLOUDINARY_URL) in .env.local / Netlify env vars.
import { v2 as cloudinary } from 'cloudinary';

export const cloudinaryEnabled = Boolean(
  process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
);

if (cloudinaryEnabled && !process.env.CLOUDINARY_URL) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const FOLDER = process.env.CLOUDINARY_FOLDER || 'shan-rent-a-car/cars';

// Upload a Buffer and return the https URL.
export function uploadBuffer(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: FOLDER, public_id: publicId, overwrite: true, resource_type: 'image', transformation: [{ width: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }] },
      (err, res) => (err ? reject(err) : resolve(res.secure_url))
    );
    stream.end(buffer);
  });
}

export { cloudinary };
