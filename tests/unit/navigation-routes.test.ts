import { describe, it, expect } from 'vitest';
import {
  APP_ROUTES,
  SIDEBAR_GROUPS,
  getBreadcrumbsForPath,
  getRouteByPath,
} from '@/config/navigation';

describe('Navigation & Route Structure', () => {
  it('defines all 5 sidebar groups and 12 primary sidebar routes', () => {
    expect(SIDEBAR_GROUPS.map((g) => g.label)).toEqual([
      'OVERVIEW',
      'DEVICES',
      'LABORATORIES',
      'LEARNING',
      'SYSTEM',
    ]);

    const expectedHrefs = [
      '/dashboard',
      '/devices',
      '/devices/zero',
      '/devices/one',
      '/protocol-lab',
      '/electronics-lab',
      '/network-lab',
      '/hardware-studio',
      '/academy',
      '/experiments',
      '/applications',
      '/settings',
    ];
    expect(APP_ROUTES.map((r) => r.href)).toEqual(expectedHrefs);
  });

  it('resolves breadcrumbs cleanly for nested device routes and lab routes', () => {
    expect(getBreadcrumbsForPath('/devices/zero')).toEqual([
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Virtual Devices', href: '/devices' },
      { label: 'Flipper Zero' },
    ]);

    expect(getBreadcrumbsForPath('/hardware-studio')).toEqual([
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: '3D Hardware Studio' },
    ]);

    expect(getRouteByPath('/protocol-lab')?.label).toBe('Protocol Lab');
  });
});
