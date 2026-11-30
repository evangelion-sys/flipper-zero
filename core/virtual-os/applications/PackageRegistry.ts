import type {
  VirtualOSAppDefinition,
  VirtualOSAppId,
  VirtualPackage,
} from '@/core/virtual-os/core/types';

export const VIRTUAL_OS_APPS: readonly VirtualOSAppDefinition[] = [
  {
    id: 'terminal',
    name: 'Virtual Terminal',
    shortName: 'Terminal',
    description: 'Allowlisted POSIX-style command interpreter & network diagnostics',
    category: 'System',
    allowMultipleWindows: true,
    defaultWidth: 560,
    defaultHeight: 390,
  },
  {
    id: 'file-manager',
    name: 'File Manager',
    shortName: 'Files',
    description: 'Inspect POSIX root tree & synchronized /mnt/flipper-vfs storage',
    category: 'Files',
    allowMultipleWindows: false,
    defaultWidth: 580,
    defaultHeight: 410,
  },
  {
    id: 'system-monitor',
    name: 'System Monitor',
    shortName: 'Monitor',
    description: 'Virtual CPU, RAM & storage telemetry sparklines',
    category: 'System',
    allowMultipleWindows: false,
    defaultWidth: 520,
    defaultHeight: 380,
  },
  {
    id: 'network-manager',
    name: 'Network Manager',
    shortName: 'Network',
    description: 'Local interfaces, DHCP leases, and quick DNS resolution',
    category: 'Network',
    allowMultipleWindows: false,
    defaultWidth: 540,
    defaultHeight: 400,
  },
  {
    id: 'settings',
    name: 'Desktop Settings',
    shortName: 'Settings',
    description: 'Hostname, wallpaper, brightness, font scale & clock offset',
    category: 'System',
    allowMultipleWindows: false,
    defaultWidth: 500,
    defaultHeight: 390,
  },
  {
    id: 'app-center',
    name: 'App Center (apt)',
    shortName: 'Apps',
    description: 'Synthetic apt-style educational package catalog',
    category: 'System',
    allowMultipleWindows: false,
    defaultWidth: 540,
    defaultHeight: 390,
  },
  {
    id: 'documentation',
    name: 'OS Documentation',
    shortName: 'Docs',
    description: 'Shell reference, VFS bridge guide & isolation boundaries',
    category: 'Docs',
    allowMultipleWindows: false,
    defaultWidth: 520,
    defaultHeight: 390,
  },
  {
    id: 'hardware-overview',
    name: 'Hardware Overview',
    shortName: 'Hardware',
    description: 'Provisional Flipper One SoC, display & M.2 profile inspector',
    category: 'Hardware',
    allowMultipleWindows: false,
    defaultWidth: 520,
    defaultHeight: 390,
  },
  {
    id: 'bluetooth-manager',
    name: 'Bluetooth / BLE',
    shortName: 'Bluetooth',
    description: 'Unified BLE educational scanner powered by Phase 5 BleLabModule',
    category: 'Hardware',
    allowMultipleWindows: false,
    defaultWidth: 560,
    defaultHeight: 410,
  },
  {
    id: 'wifi-lab',
    name: 'Wi-Fi Lab',
    shortName: 'Wi-Fi',
    description: 'Synthetic 802.11 2.4/5 GHz channel & association workbench',
    category: 'Network',
    allowMultipleWindows: false,
    defaultWidth: 560,
    defaultHeight: 410,
  },
  {
    id: 'process-manager',
    name: 'Process & Services',
    shortName: 'Processes',
    description: 'Live PID table and systemctl service start/stop/restart console',
    category: 'System',
    allowMultipleWindows: false,
    defaultWidth: 560,
    defaultHeight: 400,
  },
  {
    id: 'system-info',
    name: 'System Info',
    shortName: 'SysInfo',
    description: 'FlipperLab-SimOS release metadata & virtual runtime health',
    category: 'System',
    allowMultipleWindows: false,
    defaultWidth: 460,
    defaultHeight: 360,
  },
];

export function getVirtualOSAppDefinition(appId: VirtualOSAppId): VirtualOSAppDefinition {
  return VIRTUAL_OS_APPS.find((a) => a.id === appId) ?? VIRTUAL_OS_APPS[0];
}

const INITIAL_PACKAGES: readonly VirtualPackage[] = [
  {
    name: 'flipper-terminal',
    version: '1.4.2-edu',
    category: 'Utilities',
    sizeKb: 420,
    summary: 'Allowlisted virtual POSIX command interpreter',
    installed: true,
    preinstalled: true,
    launchAppId: 'terminal',
  },
  {
    name: 'net-tools-sim',
    version: '2.10-edu',
    category: 'Networking',
    sizeKb: 680,
    summary: 'Synthetic ip, ping, traceroute, netstat & arp inspection suite',
    installed: true,
    preinstalled: true,
    launchAppId: 'network-manager',
  },
  {
    name: 'wifi-edu-studio',
    version: '0.9.4-edu',
    category: 'Wireless',
    sizeKb: 940,
    summary: '802.11 2.4/5 GHz channel interference & association visualizer',
    installed: true,
    preinstalled: true,
    launchAppId: 'wifi-lab',
  },
  {
    name: 'ble-inspector-bridge',
    version: '1.2.0-edu',
    category: 'Wireless',
    sizeKb: 510,
    summary: 'Integration wrapper for Phase 5 BleLabModule GATT explorer',
    installed: true,
    preinstalled: true,
    launchAppId: 'bluetooth-manager',
  },
  {
    name: 'packet-analyzer-edu',
    version: '3.1.0-edu',
    category: 'Diagnostics',
    sizeKb: 1240,
    summary: 'Synthetic ICMP/ARP/DHCP/DNS/TCP/UDP/IPv6 dissector',
    installed: true,
    preinstalled: true,
    launchAppId: 'network-manager',
  },
  {
    name: 'cidr-subnet-calc',
    version: '1.0.8-edu',
    category: 'Networking',
    sizeKb: 190,
    summary: 'IPv4 subnet mask, broadcast & host-range educational helper',
    installed: false,
    preinstalled: false,
    launchAppId: 'network-manager',
  },
  {
    name: 'dns-lookup-tracer',
    version: '1.1.3-edu',
    category: 'Diagnostics',
    sizeKb: 260,
    summary: 'Virtual local A/AAAA record inspector',
    installed: false,
    preinstalled: false,
    launchAppId: 'network-manager',
  },
  {
    name: 'syslog-viewer-cli',
    version: '1.0.4-edu',
    category: 'Utilities',
    sizeKb: 150,
    summary: 'Structured syslog ring buffer reader',
    installed: false,
    preinstalled: false,
    launchAppId: 'documentation',
  },
];

export class PackageRegistry {
  private packages: VirtualPackage[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.packages = INITIAL_PACKAGES.map((p) => ({ ...p }));
  }

  public listPackages(): VirtualPackage[] {
    return this.packages.map((p) => ({ ...p }));
  }

  public installPackage(name: string): { ok: boolean; pkg?: VirtualPackage; message: string } {
    const pkg = this.packages.find((p) => p.name === name);
    if (!pkg) {
      return { ok: false, message: `E: Unable to locate synthetic package '${name}'` };
    }
    if (pkg.installed) {
      return { ok: true, pkg: { ...pkg }, message: `${pkg.name} is already the newest version (${pkg.version}).` };
    }
    pkg.installed = true;
    return { ok: true, pkg: { ...pkg }, message: `Installed synthetic package '${pkg.name}' (${pkg.version}).` };
  }

  public removePackage(name: string): { ok: boolean; pkg?: VirtualPackage; message: string } {
    const pkg = this.packages.find((p) => p.name === name);
    if (!pkg) {
      return { ok: false, message: `E: Package '${name}' is not in catalog` };
    }
    if (pkg.preinstalled) {
      return { ok: false, message: `E: Refusing to remove core system package '${pkg.name}'` };
    }
    pkg.installed = false;
    return { ok: true, pkg: { ...pkg }, message: `Removed synthetic package '${pkg.name}'.` };
  }
}
