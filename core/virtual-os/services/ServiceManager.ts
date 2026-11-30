import type {
  VirtualService,
  VirtualServiceName,
} from '@/core/virtual-os/core/types';

export class ServiceManager {
  private services: VirtualService[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    const now = Date.now();
    this.services = [
      {
        name: 'networking',
        description: 'Virtual IPv4/IPv6 network stack & interface link manager',
        status: 'active',
        enabled: true,
        pid: 42,
        lastChangedAtMs: now,
      },
      {
        name: 'dhcp-client',
        description: 'Synthetic DHCPv4 lease requester',
        status: 'active',
        enabled: true,
        pid: 44,
        lastChangedAtMs: now,
      },
      {
        name: 'dns-resolver',
        description: 'Local virtual DNS resolver stub',
        status: 'active',
        enabled: true,
        pid: 46,
        lastChangedAtMs: now,
      },
      {
        name: 'firewall',
        description: 'Synthetic packet filter rules engine',
        status: 'active',
        enabled: true,
        pid: 48,
        lastChangedAtMs: now,
      },
      {
        name: 'bluetooth',
        description: 'Virtual Bluetooth Dual/BLE coordinator service',
        status: 'active',
        enabled: true,
        pid: 51,
        lastChangedAtMs: now,
      },
      {
        name: 'wifi-edu',
        description: 'Isolated 802.11 educational wireless manager',
        status: 'active',
        enabled: true,
        pid: 53,
        lastChangedAtMs: now,
      },
      {
        name: 'syslog',
        description: 'Virtual kernel and daemon event logger',
        status: 'active',
        enabled: true,
        pid: 55,
        lastChangedAtMs: now,
      },
    ];
  }

  public listServices(): VirtualService[] {
    return this.services.map((s) => ({ ...s }));
  }

  public getService(name: VirtualServiceName): VirtualService | null {
    const found = this.services.find((s) => s.name === name);
    return found ? { ...found } : null;
  }

  public isServiceActive(name: VirtualServiceName): boolean {
    return this.services.find((s) => s.name === name)?.status === 'active';
  }

  public controlService(
    name: VirtualServiceName,
    action: 'start' | 'stop' | 'restart',
  ): { ok: boolean; service?: VirtualService; error?: string } {
    const svc = this.services.find((s) => s.name === name);
    if (!svc) {
      return { ok: false, error: `Unit '${name}.service' could not be found.` };
    }
    const now = Date.now();
    if (action === 'stop') {
      svc.status = 'inactive';
      svc.pid = null;
    } else {
      svc.status = 'active';
      svc.pid = svc.pid ?? 70 + this.services.indexOf(svc);
    }
    svc.lastChangedAtMs = now;
    return { ok: true, service: { ...svc } };
  }

  public exportServicesSnapshot(): VirtualService[] {
    return this.services.map((s) => ({ ...s }));
  }

  public importServicesSnapshot(services: VirtualService[]): void {
    this.services = services.map((s) => ({ ...s }));
  }
}
