import { test, expect } from '@playwright/test';

test.describe('Phase 10 — Public Presentation, Documentation, Identity, SEO, Backup & Security Headers', () => {
  test('serves public landing, identity pages, developer docs, legal pages, manifest, robots, and sitemap cleanly', async ({
    page,
    request,
  }) => {
    const homeResponse = await page.goto('/');
    expect(homeResponse?.status()).toBe(200);
    expect(homeResponse?.headers()['x-content-type-options']).toBe('nosniff');
    expect(homeResponse?.headers()['content-security-policy']).toContain("default-src 'self'");
    await expect(
      page.getByRole('heading', {
        name: /FLIPPER LAB: Embedded Hardware & Defensive Systems Simulator/i,
      }),
    ).toBeVisible();

    for (const path of [
      '/features',
      '/about',
      '/why',
      '/creator',
      '/mission',
      '/contact',
      '/docs',
      '/docs/getting-started',
      '/docs/architecture',
      '/docs/simulation-engine',
      '/docs/device-profiles',
      '/docs/labs',
      '/docs/virtual-os',
      '/docs/network-lab',
      '/docs/academy',
      '/docs/module-development',
      '/privacy',
      '/terms',
    ]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
    }

    await page.goto('/docs');
    await page.getByLabel(/Search documentation topics/i).fill('SimulationEngine');
    await expect(page.getByText(/Showing 2 of 9 documentation guides/i)).toBeVisible();

    await page.goto('/settings');
    await page.getByRole('tab', { name: /Backup & Portability/i }).click();
    await expect(
      page.getByRole('button', { name: /Export Full Backup JSON/i }),
    ).toBeVisible();

    const mfRes = await request.get('/manifest.webmanifest');
    expect(mfRes.status()).toBe(200);

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Disallow: /diagnostics');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain('/features');
    expect(sitemapText).toContain('/why');
    expect(sitemapText).toContain('/docs/simulation-engine');
  });
});
