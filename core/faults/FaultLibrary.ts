import type { ControlledFaultDefinition } from '@/core/faults/types';

export const RECOVERY_CONF_PATH = '/etc/network/recovery.conf';

export const CONTROLLED_FAULT_LIBRARY: readonly ControlledFaultDefinition[] = [
  {
    id: 'fault-gpio-wrong-mode',
    name: 'GPIO Incorrect Pin Mode (Input Floating LED)',
    category: 'gpio-config',
    severity: 'medium',
    targetKind: 'simulation-module',
    targetModuleId: 'electronics-gpio',
    description:
      'Configures PA7 as high-impedance INPUT while a virtual LED is attached, preventing output current drive.',
    symptoms: [
      'LED remains unlit despite HIGH toggle attempts',
      'PA7 pin reports mode=input in VirtualGPIO register view',
    ],
    validationHint: 'Configure PA7 as OUTPUT and drive level HIGH in GPIO Studio.',
    async inject(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-gpio');
      if (!s) return { ok: false, summary: 'GPIO Studio session is not active in this scope.' };
      await s.triggerAction('select-pin', { pinId: 'PA7' });
      await s.triggerAction('attach-led', { pinId: 'PA7' });
      await s.triggerAction('set-mode', { pinId: 'PA7', mode: 'input' });
      return { ok: true, summary: 'Set PA7 to INPUT mode with LED attached (drive disabled).' };
    },
    async clear(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-gpio');
      if (!s) return { ok: false, summary: 'GPIO Studio session is not active.' };
      await s.triggerAction('set-mode', { pinId: 'PA7', mode: 'output' });
      await s.triggerAction('write-level', { pinId: 'PA7', level: 'HIGH' });
      return { ok: true, summary: 'Restored PA7 to OUTPUT mode and drove HIGH.' };
    },
    isFaultPresent(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-gpio');
      if (!s) return false;
      const snap = s.getSnapshot();
      const pa7 = snap.peripherals.gpio.pins.PA7;
      return Boolean(pa7 && pa7.mode !== 'output');
    },
  },
  {
    id: 'fault-workbench-disconnected',
    name: 'Disconnected Virtual Circuit Return Path',
    category: 'circuit-connectivity',
    severity: 'high',
    targetKind: 'simulation-module',
    targetModuleId: 'electronics-workbench',
    description:
      'Loads switch-controlled LED circuit and disconnects the negative ground return wire, breaking current flow.',
    symptoms: [
      'Circuit solver reports 0 lit LEDs and 0.00 mA total current',
      'Warning lists open return path / floating cathode',
    ],
    validationHint: 'Reconnect the switch-circuit starter or close the ground return path.',
    async inject(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-workbench');
      if (!s) return { ok: false, summary: 'Electronics Workbench session is not active.' };
      await s.triggerAction('load-starter', { presetId: 'switch-circuit' });
      const wires =
        (s.getSnapshot().moduleState.wires as Array<{
          id: string;
          fromComponentId: string;
          toPinId: string;
        }>) ?? [];
      const ledReturnWire =
        wires.find((w) => w.fromComponentId.startsWith('led') && w.toPinId === 'gnd') ??
        wires.find((w) => w.fromComponentId.startsWith('led')) ??
        wires[wires.length - 1];
      if (ledReturnWire) {
        await s.triggerAction('disconnect-wire', { id: ledReturnWire.id });
      }
      return { ok: true, summary: 'Disconnected LED return wire on Electronics Workbench circuit.' };
    },
    async clear(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-workbench');
      if (!s) return { ok: false, summary: 'Electronics Workbench session is not active.' };
      await s.triggerAction('load-starter', { presetId: 'switch-circuit' });
      const components =
        (s.getSnapshot().moduleState.components as Array<{ id: string; type: string; closed?: boolean }>) ??
        [];
      const sw = components.find((c) => c.type === 'switch');
      if (sw && !sw.closed) {
        await s.triggerAction('toggle-component', { id: sw.id, closed: true });
      }
      return { ok: true, summary: 'Restored closed Switch-LED circuit continuity.' };
    },
    isFaultPresent(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-workbench');
      if (!s) return false;
      const evalRes = s.getSnapshot().moduleState.evaluation as
        | { ledLitCount?: number; warnings?: unknown[] }
        | undefined;
      return Boolean(evalRes && (evalRes.ledLitCount ?? 0) === 0);
    },
  },
  {
    id: 'fault-uart-baud-mismatch',
    name: 'UART Baud Rate Mismatch (115200 vs 9600)',
    category: 'uart-mismatch',
    severity: 'high',
    targetKind: 'simulation-module',
    targetModuleId: 'electronics-uart',
    description:
      'Misaligns UART RX sampling rate to 9600 bps while TX transmits at 115200 bps, causing garbled decode and framing errors.',
    symptoms: [
      'rxDecodedText does not match transmitted ASCII string',
      'framingErrorCount > 0 and baudMismatch = true',
    ],
    validationHint: 'Match UART RX baud rate to 115200 bps (8N1) and re-transmit.',
    async inject(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-uart');
      if (!s) return { ok: false, summary: 'UART Lab session is not active.' };
      await s.triggerAction('configure', {
        txBaudRate: 115200,
        rxBaudRate: 9600,
        messageText: 'FLIPPER',
      });
      await s.triggerAction('transmit');
      return { ok: true, summary: 'Set UART RX baud rate to 9600 bps (TX=115200 bps) and transmitted.' };
    },
    async clear(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-uart');
      if (!s) return { ok: false, summary: 'UART Lab session is not active.' };
      await s.triggerAction('configure', {
        txBaudRate: 115200,
        rxBaudRate: 115200,
        messageText: 'FLIPPER',
      });
      await s.triggerAction('transmit');
      return { ok: true, summary: 'Aligned UART RX baud rate to 115200 bps and verified clean framing.' };
    },
    isFaultPresent(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-uart');
      if (!s) return false;
      const st = s.getSnapshot().moduleState;
      return Boolean(st.baudMismatch === true || Number(st.framingErrorCount ?? 0) > 0);
    },
  },
  {
    id: 'fault-spi-mode-mismatch',
    name: 'SPI Clock Polarity/Phase Mismatch (Mode 3 vs Mode 0)',
    category: 'spi-mismatch',
    severity: 'medium',
    targetKind: 'simulation-module',
    targetModuleId: 'electronics-spi',
    description:
      'Switches SPI host controller to Mode 3 (CPOL=1, CPHA=1) instead of target Mode 0 (CPOL=0, CPHA=0), inverting idle clock and sample edge.',
    symptoms: [
      'SPI controller reports Mode 3 (CPOL=1, CPHA=1)',
      'SCLK idles HIGH instead of LOW prior to CS assertion',
    ],
    validationHint: 'Configure SPI host back to Mode 0 (CPOL=0, CPHA=0) and execute a transfer.',
    async inject(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-spi');
      if (!s) return { ok: false, summary: 'SPI Lab session is not active.' };
      await s.triggerAction('configure', { mode: 3, mosiHexInput: '9F 01' });
      await s.triggerAction('transfer');
      return { ok: true, summary: 'Switched SPI controller to Mode 3 (CPOL=1, CPHA=1).' };
    },
    async clear(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-spi');
      if (!s) return { ok: false, summary: 'SPI Lab session is not active.' };
      await s.triggerAction('configure', { mode: 0, mosiHexInput: '9F 01' });
      await s.triggerAction('transfer');
      return { ok: true, summary: 'Restored SPI controller to Mode 0 (CPOL=0, CPHA=0).' };
    },
    isFaultPresent(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-spi');
      if (!s) return false;
      return Number(s.getSnapshot().moduleState.mode ?? 0) !== 0;
    },
  },
  {
    id: 'fault-i2c-nack-target',
    name: 'I²C Slave Address NACK Failure (0x55 Unattached)',
    category: 'i2c-ack-failure',
    severity: 'medium',
    targetKind: 'simulation-module',
    targetModuleId: 'electronics-i2c',
    description:
      'Addresses unattached 7-bit target 0x55 on the virtual I²C bus, generating a NACK handshake failure.',
    symptoms: [
      'lastResult.acknowledged === false (NACK)',
      'Target 0x55 missing from I²C bus scan response',
    ],
    validationHint: 'Scan bus and address attached sensor 0x48 (TMP102) to verify ACK.',
    async inject(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-i2c');
      if (!s) return { ok: false, summary: 'I²C Lab session is not active.' };
      await s.triggerAction('execute', { address7Bit: 0x55, operation: 'read' });
      return { ok: true, summary: 'Issued I²C read to unattached address 0x55 (NACK triggered).' };
    },
    async clear(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-i2c');
      if (!s) return { ok: false, summary: 'I²C Lab session is not active.' };
      await s.triggerAction('scan');
      await s.triggerAction('execute', { address7Bit: 0x48, operation: 'read' });
      return { ok: true, summary: 'Selected attached address 0x48 and verified ACK response.' };
    },
    isFaultPresent(ctx) {
      const s = ctx.sessionsByModuleId.get('electronics-i2c');
      if (!s) return false;
      const last = s.getSnapshot().moduleState.lastResult as { acknowledged?: boolean } | null | undefined;
      return Boolean(last && last.acknowledged === false);
    },
  },
  {
    id: 'fault-vfs-permission-denied',
    name: 'Virtual OS POSIX Permission Lockout (0o000 root-only)',
    category: 'vfs-permission',
    severity: 'high',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Creates /etc/network/recovery.conf owned by root with mode 0o000, denying standard user read/write inspection.',
    symptoms: [
      'cat /etc/network/recovery.conf fails with Permission denied',
      'File mode displays ---------- (000) owned by root',
    ],
    validationHint:
      'Use Virtual OS Terminal (`sudo chmod 644 /etc/network/recovery.conf` or switch to root and chmod 644) to restore readability.',
    inject(ctx) {
      ctx.kernel.fs.writeFile(
        RECOVERY_CONF_PATH,
        '# Recovery Policy\nIFACE=eth0\nTARGET_SUBNET=10.10.0.0/24\nGATEWAY=10.10.0.1\n',
        'root',
        false,
      );
      ctx.kernel.fs.setEntryPermissions(RECOVERY_CONF_PATH, 0o000, 'root');
      ctx.kernel.notifyFileChange(RECOVERY_CONF_PATH, 'chmod');
      return { ok: true, summary: `Locked ${RECOVERY_CONF_PATH} to mode 0o000 (root).` };
    },
    clear(ctx) {
      if (!ctx.kernel.fs.getEntry(RECOVERY_CONF_PATH)) {
        ctx.kernel.fs.writeFile(
          RECOVERY_CONF_PATH,
          '# Recovery Policy\nIFACE=eth0\nTARGET_SUBNET=10.10.0.0/24\nGATEWAY=10.10.0.1\n',
          'root',
          false,
        );
      }
      ctx.kernel.fs.setEntryPermissions(RECOVERY_CONF_PATH, 0o644, 'user');
      ctx.kernel.notifyFileChange(RECOVERY_CONF_PATH, 'chmod');
      return { ok: true, summary: `Restored readable permissions (0o644) on ${RECOVERY_CONF_PATH}.` };
    },
    isFaultPresent(ctx) {
      const entry = ctx.kernel.fs.getEntry(RECOVERY_CONF_PATH);
      if (!entry) return false;
      return (entry.mode & 0o004) === 0 && (entry.mode & 0o400) === 0;
    },
  },
  {
    id: 'fault-os-service-stopped',
    name: 'Virtual OS Critical Daemons Stopped (syslog + dns-resolver)',
    category: 'os-service',
    severity: 'high',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Stops syslog and dns-resolver services inside Flipper One Virtual OS, halting name resolution and service logging.',
    symptoms: [
      'systemctl status shows syslog and dns-resolver inactive',
      'DNS queries fail reporting resolver service stopped',
    ],
    validationHint: 'Restart both `syslog` and `dns-resolver` via Service Manager or `systemctl start`.',
    inject(ctx) {
      ctx.kernel.controlService('syslog', 'stop');
      ctx.kernel.controlService('dns-resolver', 'stop');
      return { ok: true, summary: 'Stopped virtual syslog and dns-resolver services.' };
    },
    clear(ctx) {
      ctx.kernel.controlService('syslog', 'start');
      ctx.kernel.controlService('dns-resolver', 'start');
      return { ok: true, summary: 'Started virtual syslog and dns-resolver services.' };
    },
    isFaultPresent(ctx) {
      return (
        !ctx.kernel.services.isServiceActive('syslog') ||
        !ctx.kernel.services.isServiceActive('dns-resolver')
      );
    },
  },
  {
    id: 'fault-net-ipv4-subnet-mismatch',
    name: 'Incorrect IPv4 Subnet Assignment (10.99.0.10/24)',
    category: 'ipv4-config',
    severity: 'high',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Reconfigures Flipper One eth0 to 10.99.0.10/24 with unreachable gateway 10.99.0.1 outside the 10.10.0.0/24 lab LAN.',
    symptoms: [
      'ping 10.10.0.20 fails with Subnet mismatch',
      'eth0 interface shows 10.99.0.10/24 instead of 10.10.0.10/24',
    ],
    validationHint: 'Set Flipper One eth0 to 10.10.0.10/24 with gateway 10.10.0.1 (or acquire DHCP lease).',
    inject(ctx) {
      ctx.kernel.network.configureInterface('node-flipper-one', 'eth0', {
        ipCidr: '10.99.0.10/24',
        gateway: '10.99.0.1',
        up: true,
      });
      return { ok: true, summary: 'Assigned mismatched IPv4 10.99.0.10/24 to Flipper One eth0.' };
    },
    clear(ctx) {
      ctx.kernel.network.configureInterface('node-flipper-one', 'eth0', {
        ipCidr: '10.10.0.10/24',
        gateway: '10.10.0.1',
        up: true,
      });
      return { ok: true, summary: 'Restored Flipper One eth0 to 10.10.0.10/24 (GW 10.10.0.1).' };
    },
    isFaultPresent(ctx) {
      const fo = ctx.kernel.network.getNode('node-flipper-one');
      const eth0 = fo?.interfaces.find((i) => i.name === 'eth0');
      return Boolean(eth0 && eth0.ipAddress.startsWith('10.99.'));
    },
  },
  {
    id: 'fault-net-dns-nxdomain',
    name: 'Virtual DNS Missing Hostname Record (NXDOMAIN)',
    category: 'dns-resolution',
    severity: 'medium',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Removes the A record for fileserver.lab.local from the Virtual DNS server so hostname resolution fails while IP ping works.',
    symptoms: [
      'nslookup / ping fileserver.lab.local returns NXDOMAIN',
      'Direct ICMP ping 10.10.0.20 still succeeds',
    ],
    validationHint: 'Add an A record mapping fileserver.lab.local -> 10.10.0.20 on the DNS Server node.',
    inject(ctx) {
      const dns = ctx.kernel.network.getNode('node-dns');
      const rec = dns?.dnsRecords?.find(
        (r) => r.hostname === 'fileserver.lab.local' && r.type === 'A',
      );
      if (rec) {
        ctx.kernel.network.removeDnsRecord('node-dns', rec.id);
      }
      return { ok: true, summary: 'Removed fileserver.lab.local A record from Virtual DNS.' };
    },
    clear(ctx) {
      const dns = ctx.kernel.network.getNode('node-dns');
      const exists = dns?.dnsRecords?.some(
        (r) => r.hostname === 'fileserver.lab.local' && r.type === 'A',
      );
      if (!exists) {
        const srv = ctx.kernel.network.getNode('node-server-files');
        const ip = srv?.interfaces.find((i) => i.name === 'eth0')?.ipAddress ?? '10.10.0.20';
        ctx.kernel.network.addDnsRecord('node-dns', {
          hostname: 'fileserver.lab.local',
          type: 'A',
          value: ip,
          ttlSec: 300,
        });
      }
      return { ok: true, summary: 'Restored fileserver.lab.local A record on Virtual DNS.' };
    },
    isFaultPresent(ctx) {
      const dns = ctx.kernel.network.getNode('node-dns');
      if (!dns) return false;
      return !dns.dnsRecords?.some((r) => r.hostname === 'fileserver.lab.local' && r.type === 'A');
    },
  },
  {
    id: 'fault-net-routing-missing',
    name: 'Missing Cross-Subnet Default Gateway / Route',
    category: 'routing-table',
    severity: 'high',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Loads routed-wan topology (File Server on 10.20.0.20/24) and clears Flipper One default route & gateway.',
    symptoms: [
      'ping 10.20.0.20 fails reporting No route to host (different subnet and no gateway)',
      'Routing table for Flipper One has 0 routes',
    ],
    validationHint: 'Add default route 0.0.0.0/0 via 10.10.0.1 on Flipper One eth0.',
    inject(ctx) {
      ctx.kernel.loadTopology('routed-wan');
      const fo = ctx.kernel.network.getNode('node-flipper-one');
      for (const rt of fo?.routes ?? []) {
        ctx.kernel.network.removeRoute('node-flipper-one', rt.id);
      }
      ctx.kernel.network.configureInterface('node-flipper-one', 'eth0', { gateway: '' });
      // Clear eth0 gateway directly via node mutation workaround if configureInterface keeps existing when empty
      const snap = ctx.kernel.network.getSnapshot();
      const target = snap.nodes.find((n) => n.id === 'node-flipper-one');
      if (target) {
        const eth0 = target.interfaces.find((i) => i.name === 'eth0');
        if (eth0) eth0.gateway = '';
        ctx.kernel.network.importFullSnapshot(snap);
      }
      return { ok: true, summary: 'Cleared Flipper One routes/gateway on routed-wan topology.' };
    },
    clear(ctx) {
      ctx.kernel.network.configureInterface('node-flipper-one', 'eth0', { gateway: '10.10.0.1' });
      const fo = ctx.kernel.network.getNode('node-flipper-one');
      if (!fo?.routes.some((r) => r.destinationCidr === '0.0.0.0/0')) {
        ctx.kernel.network.addRoute('node-flipper-one', {
          destinationCidr: '0.0.0.0/0',
          nextHop: '10.10.0.1',
          interfaceName: 'eth0',
          metric: 100,
        });
      }
      return { ok: true, summary: 'Restored default route 0.0.0.0/0 via 10.10.0.1.' };
    },
    isFaultPresent(ctx) {
      const fo = ctx.kernel.network.getNode('node-flipper-one');
      const eth0 = fo?.interfaces.find((i) => i.name === 'eth0');
      return Boolean(fo && fo.routes.length === 0 && !eth0?.gateway);
    },
  },
  {
    id: 'fault-net-firewall-deny-icmp',
    name: 'Inbound Firewall Rule Blocking ICMP Echo',
    category: 'firewall-rule',
    severity: 'high',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Enables an inbound DENY ICMP rule from 10.10.0.0/24 on File Server, silently dropping ping probes.',
    symptoms: [
      'ICMP packets captured with status dropped-firewall',
      'Ping to fileserver.lab.local times out with 100% loss',
    ],
    validationHint: 'Disable or remove the inbound DENY ICMP rule on node-server-files.',
    inject(ctx) {
      const srv = ctx.kernel.network.getNode('node-server-files');
      const existingDeny = srv?.firewallRules.find(
        (r) => r.action === 'deny' && r.protocol === 'ICMP',
      );
      if (!existingDeny) {
        ctx.kernel.network.addFirewallRule('node-server-files', {
          direction: 'inbound',
          action: 'deny',
          protocol: 'ICMP',
          srcCidr: '10.10.0.0/24',
          dstCidr: '0.0.0.0/0',
          enabled: true,
          note: 'Injected fault: blocks inbound ICMP Echo Requests',
        });
      } else if (!existingDeny.enabled) {
        ctx.kernel.network.toggleFirewallRule('node-server-files', existingDeny.id);
      }
      return { ok: true, summary: 'Injected inbound DENY ICMP firewall rule on File Server.' };
    },
    clear(ctx) {
      const srv = ctx.kernel.network.getNode('node-server-files');
      for (const r of srv?.firewallRules ?? []) {
        if (r.action === 'deny' && r.protocol === 'ICMP' && r.enabled) {
          ctx.kernel.network.removeFirewallRule('node-server-files', r.id);
        }
      }
      return { ok: true, summary: 'Cleared inbound DENY ICMP firewall rule on File Server.' };
    },
    isFaultPresent(ctx) {
      const srv = ctx.kernel.network.getNode('node-server-files');
      return Boolean(
        srv?.firewallRules.some((r) => r.enabled && r.action === 'deny' && r.protocol === 'ICMP'),
      );
    },
  },
  {
    id: 'fault-net-packet-loss-latency',
    name: 'Synthetic Packet Loss (50%) & High Latency (+120 ms)',
    category: 'packet-loss-latency',
    severity: 'medium',
    targetKind: 'virtual-os',
    targetModuleId: 'virtual-os',
    description:
      'Applies deterministic 50% packet loss and +120 ms added round-trip latency across synthetic ICMP probes.',
    symptoms: [
      'Ping statistics report ~33–50% packet loss',
      'Average RTT exceeds 120 ms on local LAN links',
    ],
    validationHint: 'Clear transport fault injection to return packet loss to 0% and baseline latency.',
    inject(ctx) {
      ctx.kernel.network.setFaultConfig({ packetLossPercent: 50, addedLatencyMs: 120 });
      return { ok: true, summary: 'Injected deterministic 50% packet loss + 120ms synthetic latency.' };
    },
    clear(ctx) {
      ctx.kernel.network.setFaultConfig({ packetLossPercent: 0, addedLatencyMs: 0 });
      return { ok: true, summary: 'Reset synthetic packet loss (0%) and latency offset (0ms).' };
    },
    isFaultPresent(ctx) {
      const cfg = ctx.kernel.network.getFaultConfig();
      return cfg.packetLossPercent > 0 || cfg.addedLatencyMs > 0;
    },
  },
];

export function getFaultDefinitionById(id: string): ControlledFaultDefinition | undefined {
  return CONTROLLED_FAULT_LIBRARY.find((f) => f.id === id);
}
