import { siteUrl } from '@/lib/seo';

// /robots.txt — let Google see the website, but not the admin portal or the API
export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/design-2', '/invoice/'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
