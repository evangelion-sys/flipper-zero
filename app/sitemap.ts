import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/config/site';
import { DOC_ARTICLES } from '@/core/docs/catalog';

export default function sitemap(): MetadataRoute.Sitemap {
  const cleanBase = getSiteUrl();
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    priority: number;
    changeFrequency: 'weekly' | 'monthly';
  }> = [
    { path: '', priority: 1.0, changeFrequency: 'weekly' },
    { path: '/features', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/about', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/why', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/creator', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/mission', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/contact', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/docs', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/dashboard', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/devices', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/devices/zero', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/devices/one', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/academy', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/protocol-lab', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/electronics-lab', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/network-lab', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/hardware-studio', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/privacy', priority: 0.4, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.4, changeFrequency: 'monthly' },
  ];

  const docRoutes = DOC_ARTICLES.map((doc) => ({
    path: doc.href,
    priority: 0.8,
    changeFrequency: 'weekly' as const,
  }));

  return [...staticRoutes, ...docRoutes].map((r) => ({
    url: `${cleanBase}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
