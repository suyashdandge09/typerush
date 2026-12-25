import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export default function robots(): MetadataRoute.Robots {
  const base = BASE_URL.replace(/\/$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/auth/', '/profile', '/settings', '/dashboard', '/reset-password'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
