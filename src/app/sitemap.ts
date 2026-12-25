import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const publicRoutes = [
    { path: '', priority: 1.0, changeFrequency: 'weekly' as const },
    { path: '/typing', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/games', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/practice', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/multiplayer', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/leaderboard', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/achievements', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/statistics', priority: 0.6, changeFrequency: 'weekly' as const },
  ];

  return publicRoutes.map((route) => ({
    url: `${BASE_URL.replace(/\/$/, '')}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
