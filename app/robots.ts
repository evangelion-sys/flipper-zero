import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: {
      userAgent: '*',
      allow: [
        '/',
        '/features',
        '/about',
        '/why',
        '/creator',
        '/mission',
        '/contact',
        '/docs',
        '/privacy',
        '/terms',
        '/devices',
        '/devices/zero',
        '/devices/one',
        '/academy',
        '/protocol-lab',
        '/electronics-lab',
        '/network-lab',
        '/hardware-studio',
      ],
      disallow: ['/diagnostics', '/sandbox', '/settings', '/offline'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
