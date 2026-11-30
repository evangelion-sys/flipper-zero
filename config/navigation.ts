export type SidebarGroupId = 'overview' | 'devices' | 'laboratories' | 'learning' | 'system';

export type RoutePhaseStatus = 'phase-1-ready' | 'phase-2-planned' | 'phase-3-planned' | 'planned';

export interface NavRouteItem {
  id: string;
  label: string;
  href: string;
  group: SidebarGroupId;
  description: string;
  status: RoutePhaseStatus;
  keywords: string[];
}

export const SIDEBAR_GROUPS: Array<{ id: SidebarGroupId; label: string }> = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'devices', label: 'DEVICES' },
  { id: 'laboratories', label: 'LABORATORIES' },
  { id: 'learning', label: 'LEARNING' },
  { id: 'system', label: 'SYSTEM' },
];

export const APP_ROUTES: NavRouteItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    group: 'overview',
    description: 'Central workspace overview, virtual device launchpad, and laboratory directory.',
    status: 'phase-1-ready',
    keywords: ['home', 'overview', 'launchpad', 'status'],
  },
  {
    id: 'devices',
    label: 'Virtual Devices',
    href: '/devices',
    group: 'devices',
    description: 'Select and compare Flipper Zero and Flipper One hardware profiles.',
    status: 'phase-1-ready',
    keywords: ['hardware', 'profiles', 'zero', 'one', 'compare'],
  },
  {
    id: 'devices-zero',
    label: 'Flipper Zero',
    href: '/devices/zero',
    group: 'devices',
    description: 'Flipper Zero hardware profile, display model, capabilities, and pinout reference.',
    status: 'phase-1-ready',
    keywords: ['zero', 'stm32', 'subghz', 'nfc', 'rfid', 'gpio', 'ir'],
  },
  {
    id: 'devices-one',
    label: 'Flipper One',
    href: '/devices/one',
    group: 'devices',
    description: 'Flipper One provisional Linux SBC profile, expansion metadata, and capabilities.',
    status: 'phase-1-ready',
    keywords: ['one', 'linux', 'm2', 'wifi', 'ethernet', 'sbc'],
  },
  {
    id: 'protocol-lab',
    label: 'Protocol Lab',
    href: '/protocol-lab',
    group: 'laboratories',
    description: 'Synthetic NFC, 125 kHz RFID, Infrared, Sub-GHz, BLE, and iButton targets.',
    status: 'phase-1-ready',
    keywords: ['nfc', 'rfid', 'infrared', 'subghz', 'ble', 'ibutton', 'signals'],
  },
  {
    id: 'electronics-lab',
    label: 'Electronics Lab',
    href: '/electronics-lab',
    group: 'laboratories',
    description: 'GPIO, UART, SPI, I2C buses, digital waveforms, and virtual circuit bench.',
    status: 'phase-1-ready',
    keywords: ['gpio', 'uart', 'spi', 'i2c', 'logic analyzer', 'circuits'],
  },
  {
    id: 'network-lab',
    label: 'Network Lab',
    href: '/network-lab',
    group: 'laboratories',
    description: 'Flipper One-inspired virtual desktop, allowlisted Linux shell, Network Studio, and Packet Analyzer.',
    status: 'phase-1-ready',
    keywords: ['linux', 'terminal', 'network', 'wifi', 'ethernet', 'packets', 'dhcp', 'dns'],
  },
  {
    id: 'hardware-studio',
    label: '3D Hardware Studio',
    href: '/hardware-studio',
    group: 'laboratories',
    description: 'Interactive Three.js & React Three Fiber inspection studio for Flipper Zero and Flipper One.',
    status: 'phase-1-ready',
    keywords: ['3d', 'cad', 'glb', 'threejs', 'exploded view', 'studio'],
  },
  {
    id: 'academy',
    label: 'Academy',
    href: '/academy',
    group: 'learning',
    description: 'Structured learning paths (A–F), 24 interactive simulator missions, scenarios, assessments, and Knowledge Library.',
    status: 'phase-1-ready',
    keywords: ['learning', 'lessons', 'curriculum', 'missions', 'scenarios', 'assessments', 'defense', 'security'],
  },
  {
    id: 'experiments',
    label: 'Experiments',
    href: '/experiments',
    group: 'learning',
    description: 'IndexedDB-backed saved snapshots, isolated sandbox runs, and investigation reports.',
    status: 'phase-1-ready',
    keywords: ['saved', 'history', 'captures', 'indexeddb', 'artifacts', 'sandbox', 'snapshots'],
  },
  {
    id: 'applications',
    label: 'Applications',
    href: '/applications',
    group: 'learning',
    description: 'Device-scoped virtual educational applets and Flipper One Virtual OS packages.',
    status: 'phase-1-ready',
    keywords: ['apps', 'fap', 'applets', 'tools'],
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    group: 'system',
    description: 'Application preferences, notation formatting, and reduced-motion controls.',
    status: 'phase-1-ready',
    keywords: ['preferences', 'theme', 'accessibility', 'motion', 'config'],
  },
];

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function getRouteByPath(pathname: string): NavRouteItem | null {
  const exact = APP_ROUTES.find((route) => route.href === pathname);
  if (exact) return exact;
  const sorted = [...APP_ROUTES].sort((a, b) => b.href.length - a.href.length);
  return sorted.find((route) => pathname.startsWith(route.href)) ?? null;
}

export function getBreadcrumbsForPath(pathname: string): BreadcrumbItem[] {
  if (pathname === '/') {
    return [{ label: 'FLIPPER LAB' }];
  }
  if (pathname === '/devices/zero') {
    return [
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Virtual Devices', href: '/devices' },
      { label: 'Flipper Zero' },
    ];
  }
  if (pathname === '/devices/one') {
    return [
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Virtual Devices', href: '/devices' },
      { label: 'Flipper One' },
    ];
  }
  if (pathname === '/simulation') {
    return [{ label: 'FLIPPER LAB', href: '/dashboard' }, { label: 'Simulation Engine' }];
  }
  if (pathname === '/scenarios') {
    return [
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Academy', href: '/academy' },
      { label: 'Advanced Scenarios' },
    ];
  }
  if (pathname === '/sandbox') {
    return [{ label: 'FLIPPER LAB', href: '/dashboard' }, { label: 'Isolated Sandbox' }];
  }
  if (pathname === '/diagnostics') {
    return [{ label: 'FLIPPER LAB', href: '/dashboard' }, { label: 'Diagnostics Center' }];
  }
  if (pathname.startsWith('/protocol-lab/')) {
    const slug = pathname.replace('/protocol-lab/', '').split('/')[0];
    const labels: Record<string, string> = {
      subghz: 'Sub-GHz RF',
      nfc: 'NFC (13.56 MHz)',
      rfid: '125 kHz RFID',
      infrared: 'Infrared (IR)',
      ibutton: 'iButton / 1-Wire',
      ble: 'Bluetooth LE',
    };
    return [
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Protocol Lab', href: '/protocol-lab' },
      { label: labels[slug] ?? slug },
    ];
  }
  if (pathname.startsWith('/electronics-lab/')) {
    const slug = pathname.replace('/electronics-lab/', '').split('/')[0];
    const labels: Record<string, string> = {
      workbench: 'Electronics Workbench',
      gpio: 'GPIO Studio',
      uart: 'UART Serial',
      spi: 'SPI Bus',
      i2c: 'I²C Bus',
      usb: 'USB Architecture',
      'logic-analyzer': 'Logic Analyzer',
    };
    return [
      { label: 'FLIPPER LAB', href: '/dashboard' },
      { label: 'Electronics Lab', href: '/electronics-lab' },
      { label: labels[slug] ?? slug },
    ];
  }
  const route = getRouteByPath(pathname);
  if (!route) {
    return [{ label: 'FLIPPER LAB', href: '/dashboard' }, { label: 'Page' }];
  }
  return [{ label: 'FLIPPER LAB', href: '/dashboard' }, { label: route.label }];
}
