/** @type {import('next').NextConfig} */
const nextConfig = {
  // loaded only when sending email (lib/mailer.js); kept outside the bundle
  serverExternalPackages: ['nodemailer'],
  images: {
    formats: ['image/avif', 'image/webp'],
    // car photos uploaded through the admin page are served from Cloudinary
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
};
export default nextConfig;
