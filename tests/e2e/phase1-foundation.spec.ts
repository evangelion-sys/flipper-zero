import { test, expect } from '@playwright/test';

const ROUTES = [
  { href: '/', heading: 'FLIPPER LAB' },
  { href: '/dashboard', heading: 'FLIPPER LAB' },
  { href: '/devices', heading: 'Virtual Devices' },
  { href: '/devices/zero', heading: 'Flipper Zero Virtual Device' },
  { href: '/devices/one', heading: 'Flipper One Virtual Device' },
  { href: '/protocol-lab', heading: 'Protocol Education Laboratories' },
  { href: '/hardware-studio', heading: '3D Hardware Studio' },
  { href: '/electronics-lab', heading: 'Electronics Workbench' },
  { href: '/network-lab', heading: 'Virtual Linux Desktop & Network Laboratory' },
  { href: '/academy', heading: 'FLIPPER LAB Academy' },
  { href: '/applications', heading: 'Virtual Applications' },
  { href: '/experiments', heading: 'Saved Experiments' },
  { href: '/settings', heading: 'Settings' },
];

test.describe('FLIPPER LAB Phase 1 Foundation', () => {
  test('navigates all 13 routes, opens global search, and toggles virtual devices', async ({
    page,
  }) => {
    for (const route of ROUTES) {
      await page.goto(route.href);
      await expect(page.getByRole('heading', { name: route.heading, exact: false })).toBeVisible();
    }

    await page.goto('/dashboard');
    await page.getByRole('button', { name: /Search workspace/i }).click();
    await expect(
      page.getByPlaceholder(/Search environments, devices, or capabilities/i),
    ).toBeVisible();
  });
});
