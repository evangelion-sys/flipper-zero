import {
  computeSubnetInfo,
  ipMatchesCidr,
  isSameSubnet,
  isValidIpv4,
  parseCidrInput,
} from '@/core/virtual-os/networking/IpMath';
import type {
  DnsRecord,
  NetworkEngineSnapshot,
  NetworkNodeKind,
  PacketDeliveryStatus,
  PingResult,
  SampleTopologyId,
  SavedNetworkTopology,
  SyntheticPacketProtocol,
  SyntheticPacketRecord,
  TracerouteHop,
  TracerouteResult,
  VirtualFirewallRule,
  VirtualInterface,
  VirtualNetworkLink,
  VirtualNetworkNode,
  VirtualRouteEntry,
} from '@/core/virtual-os/networking/NetworkTypes';

export const PACKET_ASSUMPTION_NOTE =
  'Synthetic Packet Model: Captures represent structured Layer-2/3/4 educational metadata inside the isolated browser topology (not raw kernel PCAP sockets or real hardware radio frames).';

const MAX_PACKETS = 200;

function makeMac(seedIndex: number): string {
  const hex = (n: number) => n.toString(16).padStart(2, '0');
  return `02:46:4f:${hex((seedIndex >> 8) & 0xff)}:${hex(seedIndex & 0xff)}:1a`;
}

function makeLoopback(): VirtualInterface {
  return {
    name: 'lo',
    kind: 'loopback',
    mac: '00:00:00:00:00:00',
    ipAddress: '127.0.0.1',
    prefixLength: 8,
    gateway: '',
    ipv6Address: '::1',
    dhcpEnabled: false,
    up: true,
  };
}

function buildCampusLanTopology(faultSubnet = false, faultFirewall = false): {
  nodes: VirtualNetworkNode[];
  links: VirtualNetworkLink[];
} {
  const flipperIp = faultSubnet ? '10.99.0.10' : '10.10.0.10';
  const flipperGw = faultSubnet ? '10.99.0.1' : '10.10.0.1';

  const nodes: VirtualNetworkNode[] = [
    {
      id: 'node-flipper-one',
      label: 'Flipper One',
      hostname: 'flipper-one-sim',
      kind: 'flipper-one',
      x: 110,
      y: 190,
      interfaces: [
        makeLoopback(),
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(10),
          ipAddress: flipperIp,
          prefixLength: 24,
          gateway: flipperGw,
          ipv6Address: 'fd10:10::10',
          dhcpEnabled: false,
          up: true,
        },
        {
          name: 'wlan0',
          kind: 'wifi',
          mac: makeMac(11),
          ipAddress: '192.168.50.10',
          prefixLength: 24,
          gateway: '192.168.50.1',
          ipv6Address: 'fd50::10',
          dhcpEnabled: true,
          up: true,
        },
        {
          name: 'usb0',
          kind: 'usb',
          mac: makeMac(12),
          ipAddress: '172.16.42.2',
          prefixLength: 24,
          gateway: '172.16.42.1',
          ipv6Address: 'fd42::2',
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [
        {
          id: 'r-fo-default',
          destinationCidr: '0.0.0.0/0',
          nextHop: flipperGw,
          interfaceName: 'eth0',
          metric: 100,
        },
      ],
      firewallRules: [],
    },
    {
      id: 'node-switch-core',
      label: 'Core Switch',
      hostname: 'sw-core.lab.local',
      kind: 'switch',
      x: 295,
      y: 190,
      interfaces: [
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(20),
          ipAddress: '10.10.0.2',
          prefixLength: 24,
          gateway: '10.10.0.1',
          ipv6Address: 'fd10:10::2',
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [],
      firewallRules: [],
    },
    {
      id: 'node-router-gw',
      label: 'Lab Router',
      hostname: 'router.lab.local',
      kind: 'router',
      x: 475,
      y: 110,
      interfaces: [
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(30),
          ipAddress: '10.10.0.1',
          prefixLength: 24,
          gateway: '',
          ipv6Address: 'fd10:10::1',
          dhcpEnabled: false,
          up: true,
        },
        {
          name: 'eth1',
          kind: 'ethernet',
          mac: makeMac(31),
          ipAddress: '10.20.0.1',
          prefixLength: 24,
          gateway: '',
          ipv6Address: 'fd10:20::1',
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [],
      firewallRules: [],
    },
    {
      id: 'node-dns',
      label: 'Virtual DNS',
      hostname: 'dns.lab.local',
      kind: 'dns-server',
      x: 475,
      y: 280,
      interfaces: [
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(53),
          ipAddress: '10.10.0.53',
          prefixLength: 24,
          gateway: '10.10.0.1',
          ipv6Address: 'fd10:10::53',
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [],
      firewallRules: [],
      dnsRecords: [
        { id: 'dns-1', hostname: 'flipper-one-sim', type: 'A', value: '10.10.0.10', ttlSec: 300 },
        { id: 'dns-2', hostname: 'router.lab.local', type: 'A', value: '10.10.0.1', ttlSec: 300 },
        { id: 'dns-3', hostname: 'fileserver.lab.local', type: 'A', value: '10.10.0.20', ttlSec: 300 },
        { id: 'dns-4', hostname: 'dns.lab.local', type: 'A', value: '10.10.0.53', ttlSec: 300 },
        { id: 'dns-5', hostname: 'dhcp.lab.local', type: 'A', value: '10.10.0.5', ttlSec: 300 },
        { id: 'dns-6', hostname: 'fileserver.lab.local', type: 'AAAA', value: 'fd10:10::20', ttlSec: 300 },
      ],
    },
    {
      id: 'node-dhcp',
      label: 'DHCP Server',
      hostname: 'dhcp.lab.local',
      kind: 'dhcp-server',
      x: 295,
      y: 65,
      interfaces: [
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(5),
          ipAddress: '10.10.0.5',
          prefixLength: 24,
          gateway: '10.10.0.1',
          ipv6Address: 'fd10:10::5',
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [],
      firewallRules: [],
      dhcpPool: {
        subnetPrefix: '10.10.0',
        prefixLength: 24,
        gateway: '10.10.0.1',
        startHost: 100,
        endHost: 150,
        dnsServer: '10.10.0.53',
      },
    },
    {
      id: 'node-server-files',
      label: 'File Server',
      hostname: 'fileserver.lab.local',
      kind: 'server',
      x: 680,
      y: 190,
      interfaces: [
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(200),
          ipAddress: '10.10.0.20',
          prefixLength: 24,
          gateway: '10.10.0.1',
          ipv6Address: 'fd10:10::20',
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [],
      firewallRules: faultFirewall
        ? [
            {
              id: 'fw-fault-deny-icmp',
              direction: 'inbound',
              action: 'deny',
              protocol: 'ICMP',
              srcCidr: '10.10.0.0/24',
              dstCidr: '0.0.0.0/0',
              enabled: true,
              note: 'Fault scenario: blocks inbound ICMP Echo Requests',
            },
          ]
        : [
            {
              id: 'fw-allow-icmp',
              direction: 'inbound',
              action: 'allow',
              protocol: 'ICMP',
              srcCidr: '10.10.0.0/24',
              dstCidr: '0.0.0.0/0',
              enabled: true,
              note: 'Allow local lab subnet ICMP diagnostics',
            },
          ],
    },
  ];

  const links: VirtualNetworkLink[] = [
    {
      id: 'lnk-fo-sw',
      nodeAId: 'node-flipper-one',
      ifaceAName: 'eth0',
      nodeBId: 'node-switch-core',
      ifaceBName: 'eth0',
      up: true,
      latencyMs: 1,
      kind: 'ethernet',
    },
    {
      id: 'lnk-sw-rtr',
      nodeAId: 'node-switch-core',
      ifaceAName: 'eth0',
      nodeBId: 'node-router-gw',
      ifaceBName: 'eth0',
      up: true,
      latencyMs: 2,
      kind: 'ethernet',
    },
    {
      id: 'lnk-sw-dns',
      nodeAId: 'node-switch-core',
      ifaceAName: 'eth0',
      nodeBId: 'node-dns',
      ifaceBName: 'eth0',
      up: true,
      latencyMs: 1,
      kind: 'ethernet',
    },
    {
      id: 'lnk-sw-dhcp',
      nodeAId: 'node-switch-core',
      ifaceAName: 'eth0',
      nodeBId: 'node-dhcp',
      ifaceBName: 'eth0',
      up: true,
      latencyMs: 1,
      kind: 'ethernet',
    },
    {
      id: 'lnk-sw-srv',
      nodeAId: 'node-switch-core',
      ifaceAName: 'eth0',
      nodeBId: 'node-server-files',
      ifaceBName: 'eth0',
      up: true,
      latencyMs: 2,
      kind: 'ethernet',
    },
  ];

  return { nodes, links };
}

function buildRoutedWanTopology(): {
  nodes: VirtualNetworkNode[];
  links: VirtualNetworkLink[];
} {
  const base = buildCampusLanTopology(false, false);
  const srv = base.nodes.find((n) => n.id === 'node-server-files')!;
  srv.interfaces[0].ipAddress = '10.20.0.20';
  srv.interfaces[0].gateway = '10.20.0.1';
  srv.interfaces[0].ipv6Address = 'fd10:20::20';

  const dnsNode = base.nodes.find((n) => n.id === 'node-dns')!;
  const rec = dnsNode.dnsRecords?.find((r) => r.hostname === 'fileserver.lab.local' && r.type === 'A');
  if (rec) rec.value = '10.20.0.20';

  const links = base.links.filter((l) => l.id !== 'lnk-sw-srv');
  links.push({
    id: 'lnk-rtr-srv',
    nodeAId: 'node-router-gw',
    ifaceAName: 'eth1',
    nodeBId: 'node-server-files',
    ifaceBName: 'eth0',
    up: true,
    latencyMs: 6,
    kind: 'wan',
  });

  return { nodes: base.nodes, links };
}

export class NetworkEngine {
  private topologyId: SampleTopologyId = 'campus-lan';
  private nodes: VirtualNetworkNode[] = [];
  private links: VirtualNetworkLink[] = [];
  private packets: SyntheticPacketRecord[] = [];
  private packetSeq = 0;
  private itemSeq = 1;
  private networkingEnabled = true;
  private dnsServiceEnabled = true;
  private dhcpServiceEnabled = true;
  private firewallServiceEnabled = true;
  private faultPacketLossPercent = 0;
  private faultAddedLatencyMs = 0;

  constructor() {
    this.loadSampleTopology('campus-lan');
  }

  public setFaultConfig(patch: { packetLossPercent?: number; addedLatencyMs?: number }): void {
    if (typeof patch.packetLossPercent === 'number' && Number.isFinite(patch.packetLossPercent)) {
      this.faultPacketLossPercent = Math.min(100, Math.max(0, Math.round(patch.packetLossPercent)));
    }
    if (typeof patch.addedLatencyMs === 'number' && Number.isFinite(patch.addedLatencyMs)) {
      this.faultAddedLatencyMs = Math.min(2000, Math.max(0, Math.round(patch.addedLatencyMs)));
    }
  }

  public getFaultConfig(): { packetLossPercent: number; addedLatencyMs: number } {
    return {
      packetLossPercent: this.faultPacketLossPercent,
      addedLatencyMs: this.faultAddedLatencyMs,
    };
  }

  public setServiceStates(states: {
    networking: boolean;
    dns: boolean;
    dhcp: boolean;
    firewall: boolean;
  }): void {
    this.networkingEnabled = states.networking;
    this.dnsServiceEnabled = states.dns;
    this.dhcpServiceEnabled = states.dhcp;
    this.firewallServiceEnabled = states.firewall;
  }

  public getActiveTopologyId(): SampleTopologyId {
    return this.topologyId;
  }

  public loadSampleTopology(id: SampleTopologyId): void {
    this.topologyId = id;
    this.faultPacketLossPercent = 0;
    this.faultAddedLatencyMs = 0;
    const built =
      id === 'routed-wan'
        ? buildRoutedWanTopology()
        : id === 'fault-subnet'
          ? buildCampusLanTopology(true, false)
          : id === 'fault-firewall'
            ? buildCampusLanTopology(false, true)
            : buildCampusLanTopology(false, false);

    this.nodes = built.nodes;
    this.links = built.links;
    this.packets = [];
    this.packetSeq = 0;
    this.recordPacket({
      protocol: 'ARP',
      srcNodeId: 'node-flipper-one',
      dstNodeId: 'node-router-gw',
      srcIp: this.getPrimaryIp('node-flipper-one') ?? '10.10.0.10',
      dstIp: '10.10.0.1',
      srcMac: makeMac(10),
      dstMac: 'ff:ff:ff:ff:ff:ff',
      sizeBytes: 42,
      ttl: 64,
      summary: `Synthetic ARP Who-Has gateway check on ${id}`,
      deliveryStatus: 'delivered',
      headers: { op: 'request', vlan: 1 },
      payloadPreview: 'ARP Gratuitous / Link Init',
    });
  }

  public getSnapshot(): NetworkEngineSnapshot {
    return {
      topologyId: this.topologyId,
      nodes: this.listNodes(),
      links: this.listLinks(),
      packets: this.listPackets(),
      arpCache: this.buildArpCache(),
    };
  }

  public listNodes(): VirtualNetworkNode[] {
    return this.nodes.map((n) => ({
      ...n,
      interfaces: n.interfaces.map((i) => ({ ...i })),
      routes: n.routes.map((r) => ({ ...r })),
      firewallRules: n.firewallRules.map((f) => ({ ...f })),
      dnsRecords: n.dnsRecords ? n.dnsRecords.map((d) => ({ ...d })) : undefined,
      dhcpPool: n.dhcpPool ? { ...n.dhcpPool } : undefined,
    }));
  }

  public listLinks(): VirtualNetworkLink[] {
    return this.links.map((l) => ({ ...l }));
  }

  public listPackets(): SyntheticPacketRecord[] {
    return [...this.packets];
  }

  public clearPackets(): void {
    this.packets = [];
  }

  public getNode(nodeId: string): VirtualNetworkNode | null {
    return this.listNodes().find((n) => n.id === nodeId) ?? null;
  }

  private getMutableNode(nodeId: string): VirtualNetworkNode | undefined {
    return this.nodes.find((n) => n.id === nodeId);
  }

  private getPrimaryInterface(nodeId: string): VirtualInterface | null {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) return null;
    return node.interfaces.find((i) => i.up && i.name !== 'lo') ?? node.interfaces[0] ?? null;
  }

  private getPrimaryIp(nodeId: string): string | null {
    return this.getPrimaryInterface(nodeId)?.ipAddress ?? null;
  }

  public moveNode(nodeId: string, x: number, y: number): void {
    const node = this.getMutableNode(nodeId);
    if (!node) return;
    node.x = Math.max(40, Math.min(780, Math.round(x)));
    node.y = Math.max(40, Math.min(340, Math.round(y)));
  }

  public addNode(kind: NetworkNodeKind, label?: string): VirtualNetworkNode {
    this.itemSeq += 1;
    const id = `node-${kind}-${this.itemSeq}`;
    const hostOctet = Math.min(249, 60 + this.itemSeq);
    const cleanLabel = label?.trim() || `${kind.toUpperCase()} ${this.itemSeq}`;
    const created: VirtualNetworkNode = {
      id,
      label: cleanLabel,
      hostname: `${kind}-${this.itemSeq}.lab.local`,
      kind,
      x: 160 + ((this.itemSeq * 65) % 480),
      y: 90 + ((this.itemSeq * 50) % 210),
      interfaces: [
        {
          name: 'eth0',
          kind: 'ethernet',
          mac: makeMac(100 + this.itemSeq),
          ipAddress: `10.10.0.${hostOctet}`,
          prefixLength: 24,
          gateway: '10.10.0.1',
          ipv6Address: `fd10:10::${hostOctet}`,
          dhcpEnabled: false,
          up: true,
        },
      ],
      routes: [],
      firewallRules: [],
      dnsRecords: kind === 'dns-server' ? [] : undefined,
      dhcpPool:
        kind === 'dhcp-server'
          ? {
              subnetPrefix: '10.10.0',
              prefixLength: 24,
              gateway: '10.10.0.1',
              startHost: 160,
              endHost: 199,
              dnsServer: '10.10.0.53',
            }
          : undefined,
    };
    this.nodes.push(created);
    return this.getNode(id)!;
  }

  public removeNode(nodeId: string): { ok: boolean; error?: string } {
    if (nodeId === 'node-flipper-one') {
      return { ok: false, error: 'Cannot remove primary Flipper One node.' };
    }
    const exists = this.nodes.some((n) => n.id === nodeId);
    if (!exists) return { ok: false, error: 'Node not found.' };
    this.nodes = this.nodes.filter((n) => n.id !== nodeId);
    this.links = this.links.filter((l) => l.nodeAId !== nodeId && l.nodeBId !== nodeId);
    return { ok: true };
  }

  public connectNodes(
    nodeAId: string,
    ifaceAName: string,
    nodeBId: string,
    ifaceBName: string,
  ): { ok: boolean; link?: VirtualNetworkLink; error?: string } {
    if (nodeAId === nodeBId) {
      return { ok: false, error: 'Cannot link a node to itself.' };
    }
    const a = this.nodes.find((n) => n.id === nodeAId);
    const b = this.nodes.find((n) => n.id === nodeBId);
    if (!a || !b) return { ok: false, error: 'Source or target node missing.' };

    const duplicate = this.links.some(
      (l) =>
        (l.nodeAId === nodeAId && l.nodeBId === nodeBId) ||
        (l.nodeAId === nodeBId && l.nodeBId === nodeAId),
    );
    if (duplicate) {
      return { ok: false, error: 'A link already connects these two nodes.' };
    }

    this.itemSeq += 1;
    const link: VirtualNetworkLink = {
      id: `lnk-${this.itemSeq}`,
      nodeAId,
      ifaceAName,
      nodeBId,
      ifaceBName,
      up: true,
      latencyMs: 2,
      kind: a.kind === 'wifi-ap' || b.kind === 'wifi-ap' ? 'wifi' : 'ethernet',
    };
    this.links.push(link);
    return { ok: true, link: { ...link } };
  }

  public disconnectLink(linkId: string): void {
    this.links = this.links.filter((l) => l.id !== linkId);
  }

  public configureInterface(
    nodeId: string,
    ifaceName: string,
    patch: { ipCidr?: string; gateway?: string; up?: boolean; dhcpEnabled?: boolean },
  ): { ok: boolean; interface?: VirtualInterface; error?: string } {
    const node = this.getMutableNode(nodeId);
    if (!node) return { ok: false, error: 'Node not found.' };
    const iface = node.interfaces.find((i) => i.name === ifaceName);
    if (!iface) return { ok: false, error: `Interface '${ifaceName}' not found.` };

    if (patch.ipCidr !== undefined) {
      const parsed = parseCidrInput(patch.ipCidr);
      if (!parsed) {
        return { ok: false, error: `Invalid IPv4 CIDR '${patch.ipCidr}' (expected e.g. 10.10.0.10/24).` };
      }
      iface.ipAddress = parsed.ip;
      iface.prefixLength = parsed.prefixLength;
    }

    if (patch.gateway !== undefined && patch.gateway.trim() !== '') {
      if (!isValidIpv4(patch.gateway)) {
        return { ok: false, error: `Invalid gateway IPv4 address '${patch.gateway}'.` };
      }
      iface.gateway = patch.gateway.trim();
    }

    if (patch.up !== undefined) {
      iface.up = patch.up;
    }
    if (patch.dhcpEnabled !== undefined) {
      iface.dhcpEnabled = patch.dhcpEnabled;
    }

    return { ok: true, interface: { ...iface } };
  }

  public addRoute(
    nodeId: string,
    route: Omit<VirtualRouteEntry, 'id'>,
  ): { ok: boolean; route?: VirtualRouteEntry; error?: string } {
    const node = this.getMutableNode(nodeId);
    if (!node) return { ok: false, error: 'Node not found.' };
    if (route.destinationCidr !== '0.0.0.0/0' && !parseCidrInput(route.destinationCidr)) {
      return { ok: false, error: `Invalid destination CIDR '${route.destinationCidr}'.` };
    }
    if (!isValidIpv4(route.nextHop)) {
      return { ok: false, error: `Invalid next-hop IPv4 '${route.nextHop}'.` };
    }
    this.itemSeq += 1;
    const entry: VirtualRouteEntry = { ...route, id: `rt-${this.itemSeq}` };
    node.routes.push(entry);
    return { ok: true, route: { ...entry } };
  }

  public removeRoute(nodeId: string, routeId: string): void {
    const node = this.getMutableNode(nodeId);
    if (!node) return;
    node.routes = node.routes.filter((r) => r.id !== routeId);
  }

  public addFirewallRule(
    nodeId: string,
    rule: Omit<VirtualFirewallRule, 'id'>,
  ): { ok: boolean; rule?: VirtualFirewallRule; error?: string } {
    const node = this.getMutableNode(nodeId);
    if (!node) return { ok: false, error: 'Node not found.' };
    this.itemSeq += 1;
    const created: VirtualFirewallRule = { ...rule, id: `fw-${this.itemSeq}` };
    node.firewallRules.push(created);
    return { ok: true, rule: { ...created } };
  }

  public toggleFirewallRule(nodeId: string, ruleId: string): void {
    const node = this.getMutableNode(nodeId);
    if (!node) return;
    const rule = node.firewallRules.find((r) => r.id === ruleId);
    if (rule) rule.enabled = !rule.enabled;
  }

  public removeFirewallRule(nodeId: string, ruleId: string): void {
    const node = this.getMutableNode(nodeId);
    if (!node) return;
    node.firewallRules = node.firewallRules.filter((r) => r.id !== ruleId);
  }

  public addDnsRecord(
    nodeId: string,
    record: Omit<DnsRecord, 'id'>,
  ): { ok: boolean; record?: DnsRecord; error?: string } {
    const node = this.getMutableNode(nodeId);
    if (!node) return { ok: false, error: 'DNS node not found.' };
    this.itemSeq += 1;
    const created: DnsRecord = { ...record, id: `dns-${this.itemSeq}` };
    node.dnsRecords = [...(node.dnsRecords ?? []), created];
    return { ok: true, record: { ...created } };
  }

  public removeDnsRecord(nodeId: string, recordId: string): void {
    const node = this.getMutableNode(nodeId);
    if (!node || !node.dnsRecords) return;
    node.dnsRecords = node.dnsRecords.filter((r) => r.id !== recordId);
  }

  public requestDhcpLease(
    nodeId: string,
    ifaceName: string,
  ): { ok: boolean; assignedIp?: string; gateway?: string; dnsServer?: string; error?: string } {
    if (!this.networkingEnabled || !this.dhcpServiceEnabled) {
      return { ok: false, error: 'DHCP client or networking service is inactive.' };
    }
    const client = this.getMutableNode(nodeId);
    if (!client) return { ok: false, error: 'Client node not found.' };
    const iface = client.interfaces.find((i) => i.name === ifaceName);
    if (!iface || !iface.up) {
      return { ok: false, error: `Interface '${ifaceName}' is down or missing.` };
    }

    const dhcpServer = this.nodes.find((n) => n.kind === 'dhcp-server' && n.dhcpPool);
    if (!dhcpServer || !dhcpServer.dhcpPool) {
      return { ok: false, error: 'No virtual DHCP server available in topology.' };
    }

    const path = this.findPhysicalPath(nodeId, dhcpServer.id);
    if (!path) {
      return { ok: false, error: 'DHCP Discover could not reach the DHCP server (check links).' };
    }

    const pool = dhcpServer.dhcpPool;
    const usedIps = new Set(
      this.nodes.flatMap((n) => n.interfaces.map((i) => i.ipAddress)),
    );

    let chosenIp: string | null = null;
    for (let host = pool.startHost; host <= pool.endHost; host += 1) {
      const candidate = `${pool.subnetPrefix}.${host}`;
      if (!usedIps.has(candidate)) {
        chosenIp = candidate;
        break;
      }
    }

    if (!chosenIp) {
      return { ok: false, error: 'DHCP pool exhausted — no free IPv4 leases available.' };
    }

    iface.ipAddress = chosenIp;
    iface.prefixLength = pool.prefixLength;
    iface.gateway = pool.gateway;
    iface.dhcpEnabled = true;

    const dhcpIp = this.getPrimaryIp(dhcpServer.id) ?? '10.10.0.5';
    this.recordPacket({
      protocol: 'DHCP',
      srcNodeId: nodeId,
      dstNodeId: dhcpServer.id,
      srcIp: '0.0.0.0',
      dstIp: '255.255.255.255',
      srcMac: iface.mac,
      dstMac: 'ff:ff:ff:ff:ff:ff',
      sizeBytes: 300,
      ttl: 64,
      summary: `DHCP Discover/Request from ${client.label}:${iface.name}`,
      deliveryStatus: 'delivered',
      headers: { messageType: 'DISCOVER/REQUEST', xid: '0x4f1a0001' },
      payloadPreview: `Requested lease on ${iface.name}`,
    });
    this.recordPacket({
      protocol: 'DHCP',
      srcNodeId: dhcpServer.id,
      dstNodeId: nodeId,
      srcIp: dhcpIp,
      dstIp: chosenIp,
      srcMac: this.getPrimaryInterface(dhcpServer.id)?.mac ?? makeMac(5),
      dstMac: iface.mac,
      sizeBytes: 312,
      ttl: 64,
      summary: `DHCP Offer/ACK ${chosenIp}/${pool.prefixLength} (GW ${pool.gateway})`,
      deliveryStatus: 'delivered',
      headers: {
        messageType: 'OFFER/ACK',
        yiaddr: chosenIp,
        router: pool.gateway,
        dns: pool.dnsServer,
      },
      payloadPreview: `Lease granted: ${chosenIp}/${pool.prefixLength}`,
    });

    return {
      ok: true,
      assignedIp: `${chosenIp}/${pool.prefixLength}`,
      gateway: pool.gateway,
      dnsServer: pool.dnsServer,
    };
  }

  public resolveDns(
    hostname: string,
    recordType: 'A' | 'AAAA' = 'A',
    fromNodeId = 'node-flipper-one',
  ): { ok: boolean; value?: string; serverLabel?: string; error?: string } {
    if (isValidIpv4(hostname)) {
      return { ok: true, value: hostname, serverLabel: 'direct-ipv4' };
    }
    if (!this.networkingEnabled || !this.dnsServiceEnabled) {
      return { ok: false, error: 'DNS resolver or networking service is stopped.' };
    }

    const dnsNode = this.nodes.find((n) => n.kind === 'dns-server' && n.dnsRecords);
    if (!dnsNode) {
      return { ok: false, error: 'No virtual DNS server node in topology.' };
    }
    const path = this.findPhysicalPath(fromNodeId, dnsNode.id);
    if (!path) {
      return { ok: false, error: 'DNS server unreachable over physical links.' };
    }

    const cleanHost = hostname.trim().toLowerCase();
    const record = dnsNode.dnsRecords?.find(
      (r) => r.hostname.toLowerCase() === cleanHost && r.type === recordType,
    );

    const srcIp = this.getPrimaryIp(fromNodeId) ?? '10.10.0.10';
    const dnsIp = this.getPrimaryIp(dnsNode.id) ?? '10.10.0.53';

    this.recordPacket({
      protocol: 'DNS',
      srcNodeId: fromNodeId,
      dstNodeId: dnsNode.id,
      srcIp,
      dstIp: dnsIp,
      srcMac: this.getPrimaryInterface(fromNodeId)?.mac ?? makeMac(10),
      dstMac: this.getPrimaryInterface(dnsNode.id)?.mac ?? makeMac(53),
      sizeBytes: 74,
      ttl: 64,
      summary: `DNS Standard Query ${recordType} ${cleanHost}`,
      deliveryStatus: record ? 'delivered' : 'unreachable',
      headers: { qtype: recordType, qname: cleanHost, port: 53 },
      payloadPreview: record
        ? `Answer: ${cleanHost} -> ${record.value}`
        : `NXDOMAIN: ${cleanHost}`,
    });

    if (!record) {
      return { ok: false, error: `NXDOMAIN: '${cleanHost}' (${recordType}) not found.` };
    }

    return { ok: true, value: record.value, serverLabel: dnsNode.label };
  }

  private findPhysicalPath(srcId: string, dstId: string): VirtualNetworkNode[] | null {
    if (srcId === dstId) {
      const node = this.nodes.find((n) => n.id === srcId);
      return node ? [node] : null;
    }

    const queue: string[][] = [[srcId]];
    const visited = new Set<string>([srcId]);

    while (queue.length > 0) {
      const path = queue.shift()!;
      const tail = path[path.length - 1];

      for (const link of this.links) {
        if (!link.up) continue;
        const neighbor =
          link.nodeAId === tail ? link.nodeBId : link.nodeBId === tail ? link.nodeAId : null;
        if (!neighbor || visited.has(neighbor)) continue;

        const nextNode = this.nodes.find((n) => n.id === neighbor);
        if (!nextNode) continue;

        const hasUpIface = nextNode.interfaces.some((i) => i.up && i.name !== 'lo');
        if (!hasUpIface) continue;

        const nextPath = [...path, neighbor];
        if (neighbor === dstId) {
          return nextPath
            .map((id) => this.nodes.find((n) => n.id === id)!)
            .filter(Boolean);
        }
        visited.add(neighbor);
        queue.push(nextPath);
      }
    }
    return null;
  }

  private evaluateFirewall(
    targetNode: VirtualNetworkNode,
    protocol: SyntheticPacketProtocol,
    srcIp: string,
    dstIp: string,
  ): { allowed: boolean; ruleNote?: string } {
    if (!this.firewallServiceEnabled) {
      return { allowed: true };
    }
    const rules = targetNode.firewallRules.filter((r) => r.enabled && r.direction === 'inbound');
    for (const rule of rules) {
      const protoMatch = rule.protocol === 'ANY' || rule.protocol === protocol;
      const srcMatch = ipMatchesCidr(srcIp, rule.srcCidr);
      const dstMatch = ipMatchesCidr(dstIp, rule.dstCidr);
      if (protoMatch && srcMatch && dstMatch) {
        if (rule.action === 'deny') {
          return { allowed: false, ruleNote: rule.note || 'Blocked by inbound deny rule' };
        }
        return { allowed: true, ruleNote: rule.note };
      }
    }
    return { allowed: true };
  }

  private evaluateRouting(
    srcNode: VirtualNetworkNode,
    dstNode: VirtualNetworkNode,
    dstIp: string,
  ): { ok: boolean; hopIp: string; reason?: string } {
    const srcIface = srcNode.interfaces.find((i) => i.up && i.name !== 'lo');
    if (!srcIface) {
      return { ok: false, hopIp: '', reason: `${srcNode.label} has no active interface.` };
    }

    if (isSameSubnet(srcIface.ipAddress, srcIface.prefixLength, dstIp)) {
      return { ok: true, hopIp: dstIp };
    }

    const matchingRoute = srcNode.routes.find((r) => ipMatchesCidr(dstIp, r.destinationCidr));
    const gwIp = matchingRoute?.nextHop || srcIface.gateway;
    if (!gwIp) {
      return {
        ok: false,
        hopIp: '',
        reason: `No route to host ${dstIp} (different subnet and no gateway).`,
      };
    }

    if (!isSameSubnet(srcIface.ipAddress, srcIface.prefixLength, gwIp)) {
      return {
        ok: false,
        hopIp: '',
        reason: `Subnet mismatch: ${srcIface.ipAddress}/${srcIface.prefixLength} cannot reach gateway ${gwIp}.`,
      };
    }

    const routerNode = this.nodes.find((n) =>
      n.kind === 'router' && n.interfaces.some((i) => i.up && i.ipAddress === gwIp),
    );
    if (!routerNode) {
      return {
        ok: false,
        hopIp: '',
        reason: `Gateway ${gwIp} is unreachable or offline.`,
      };
    }

    const routerCanReachDst = routerNode.interfaces.some(
      (i) => i.up && isSameSubnet(i.ipAddress, i.prefixLength, dstIp),
    );
    if (!routerCanReachDst && dstNode.id !== routerNode.id) {
      return {
        ok: false,
        hopIp: gwIp,
        reason: `Router ${routerNode.label} lacks an interface in ${dstIp}'s subnet.`,
      };
    }

    return { ok: true, hopIp: gwIp };
  }

  public ping(
    srcNodeId: string,
    target: string,
    count = 3,
    _sessionTag?: string,
  ): PingResult {
    if (!this.networkingEnabled) {
      return {
        ok: false,
        targetHost: target,
        resolvedIp: null,
        transmitted: count,
        received: 0,
        lossPercent: 100,
        avgLatencyMs: null,
        lines: ['ping: networking service is stopped (`systemctl start networking`).'],
        reason: 'Networking service inactive',
      };
    }

    const srcNode = this.nodes.find((n) => n.id === srcNodeId);
    if (!srcNode) {
      return {
        ok: false,
        targetHost: target,
        resolvedIp: null,
        transmitted: 0,
        received: 0,
        lossPercent: 100,
        avgLatencyMs: null,
        lines: [`ping: unknown source node '${srcNodeId}'`],
      };
    }

    if (target === '127.0.0.1' || target === 'localhost') {
      const lines = [
        `PING ${target} (127.0.0.1): 56 synthetic data bytes`,
        ...Array.from({ length: count }, (_, i) => `64 bytes from 127.0.0.1: icmp_seq=${i + 1} ttl=64 time=0.1 ms`),
        `--- ${target} ping statistics ---`,
        `${count} packets transmitted, ${count} received, 0% packet loss`,
      ];
      return {
        ok: true,
        targetHost: target,
        resolvedIp: '127.0.0.1',
        transmitted: count,
        received: count,
        lossPercent: 0,
        avgLatencyMs: 0.1,
        lines,
      };
    }

    let resolvedIp = target.trim();
    if (!isValidIpv4(resolvedIp)) {
      const dnsRes = this.resolveDns(resolvedIp, 'A', srcNodeId);
      if (!dnsRes.ok || !dnsRes.value) {
        return {
          ok: false,
          targetHost: target,
          resolvedIp: null,
          transmitted: 0,
          received: 0,
          lossPercent: 100,
          avgLatencyMs: null,
          lines: [`ping: ${target}: ${dnsRes.error ?? 'Name resolution failed'}`],
          reason: dnsRes.error,
        };
      }
      resolvedIp = dnsRes.value;
    }

    const dstNode = this.nodes.find((n) =>
      n.interfaces.some((i) => i.up && i.ipAddress === resolvedIp),
    );
    const srcIface = this.getPrimaryInterface(srcNodeId);
    const srcIp = srcIface?.ipAddress ?? '0.0.0.0';

    if (!dstNode) {
      this.recordPacket({
        protocol: 'ICMP',
        srcNodeId,
        dstNodeId: 'unknown',
        srcIp,
        dstIp: resolvedIp,
        srcMac: srcIface?.mac ?? makeMac(10),
        dstMac: '00:00:00:00:00:00',
        sizeBytes: 64,
        ttl: 64,
        summary: `ICMP Echo Request -> ${resolvedIp} (Destination Host Unreachable)`,
        deliveryStatus: 'unreachable',
        headers: { type: 8, code: 0 },
        payloadPreview: 'No host owns destination IP',
      });
      return {
        ok: false,
        targetHost: target,
        resolvedIp,
        transmitted: count,
        received: 0,
        lossPercent: 100,
        avgLatencyMs: null,
        lines: [
          `PING ${target} (${resolvedIp}): 56 synthetic data bytes`,
          `From ${srcIp} icmp_seq=1 Destination Host Unreachable`,
          `${count} packets transmitted, 0 received, 100% packet loss`,
        ],
        reason: 'Destination IP not assigned to any active node interface',
      };
    }

    const path = this.findPhysicalPath(srcNodeId, dstNode.id);
    if (!path) {
      this.recordPacket({
        protocol: 'ICMP',
        srcNodeId,
        dstNodeId: dstNode.id,
        srcIp,
        dstIp: resolvedIp,
        srcMac: srcIface?.mac ?? makeMac(10),
        dstMac: this.getPrimaryInterface(dstNode.id)?.mac ?? makeMac(200),
        sizeBytes: 64,
        ttl: 64,
        summary: `ICMP Echo Request -> ${resolvedIp} (No link path)`,
        deliveryStatus: 'unreachable',
        headers: { type: 8, code: 0 },
        payloadPreview: 'Disconnected topology link',
      });
      return {
        ok: false,
        targetHost: target,
        resolvedIp,
        transmitted: count,
        received: 0,
        lossPercent: 100,
        avgLatencyMs: null,
        lines: [
          `PING ${target} (${resolvedIp}): 56 synthetic data bytes`,
          'ping: Network is unreachable (no connected path in topology)',
        ],
        reason: 'Topology link disconnected',
      };
    }

    const routeEval = this.evaluateRouting(srcNode, dstNode, resolvedIp);
    if (!routeEval.ok) {
      this.recordPacket({
        protocol: 'ICMP',
        srcNodeId,
        dstNodeId: dstNode.id,
        srcIp,
        dstIp: resolvedIp,
        srcMac: srcIface?.mac ?? makeMac(10),
        dstMac: this.getPrimaryInterface(dstNode.id)?.mac ?? makeMac(200),
        sizeBytes: 64,
        ttl: 64,
        summary: `ICMP Echo Request dropped: ${routeEval.reason}`,
        deliveryStatus: 'unreachable',
        headers: { type: 8, code: 0 },
        payloadPreview: routeEval.reason ?? 'Routing failure',
      });
      return {
        ok: false,
        targetHost: target,
        resolvedIp,
        transmitted: count,
        received: 0,
        lossPercent: 100,
        avgLatencyMs: null,
        lines: [
          `PING ${target} (${resolvedIp}): 56 synthetic data bytes`,
          `Routing error: ${routeEval.reason}`,
          `${count} packets transmitted, 0 received, 100% packet loss`,
        ],
        reason: routeEval.reason,
      };
    }

    const fw = this.evaluateFirewall(dstNode, 'ICMP', srcIp, resolvedIp);
    if (!fw.allowed) {
      this.recordPacket({
        protocol: 'ICMP',
        srcNodeId,
        dstNodeId: dstNode.id,
        srcIp,
        dstIp: resolvedIp,
        srcMac: srcIface?.mac ?? makeMac(10),
        dstMac: this.getPrimaryInterface(dstNode.id)?.mac ?? makeMac(200),
        sizeBytes: 64,
        ttl: 64,
        summary: `ICMP Echo Request DROPPED by firewall on ${dstNode.label}`,
        deliveryStatus: 'dropped-firewall',
        headers: { type: 8, code: 0, firewallAction: 'DROP' },
        payloadPreview: fw.ruleNote ?? 'Inbound ICMP blocked',
      });
      return {
        ok: false,
        targetHost: target,
        resolvedIp,
        transmitted: count,
        received: 0,
        lossPercent: 100,
        avgLatencyMs: null,
        lines: [
          `PING ${target} (${resolvedIp}): 56 synthetic data bytes`,
          `Request timeout — dropped by ${dstNode.label} firewall (${fw.ruleNote})`,
          `${count} packets transmitted, 0 received, 100% packet loss`,
        ],
        reason: fw.ruleNote ?? 'Dropped by firewall rule',
      };
    }

    let pathLatency = 0;
    for (let i = 0; i < path.length - 1; i += 1) {
      const lnk = this.links.find(
        (l) =>
          (l.nodeAId === path[i].id && l.nodeBId === path[i + 1].id) ||
          (l.nodeBId === path[i].id && l.nodeAId === path[i + 1].id),
      );
      pathLatency += lnk?.latencyMs ?? 2;
    }

    const addedLatency = this.faultAddedLatencyMs;
    const lossPct = this.faultPacketLossPercent;
    const rttList: number[] = [];
    const lines = [`PING ${target} (${resolvedIp}): 56 synthetic data bytes`];
    let receivedCount = 0;
    for (let seq = 1; seq <= count; seq += 1) {
      const dropped =
        lossPct > 0 &&
        Math.floor((seq * lossPct) / 100) > Math.floor(((seq - 1) * lossPct) / 100);
      if (dropped) {
        lines.push(`Request timeout for icmp_seq ${seq} (synthetic packet loss fault)`);
        continue;
      }
      receivedCount += 1;
      const rtt = Number((pathLatency * 2 + addedLatency + (seq % 2) * 0.2).toFixed(1));
      rttList.push(rtt);
      lines.push(`64 bytes from ${resolvedIp}: icmp_seq=${seq} ttl=${64 - (path.length - 1)} time=${rtt} ms`);
    }

    const actualLossPct = Math.round(((count - receivedCount) / Math.max(1, count)) * 100);
    const deliveryStatus: PacketDeliveryStatus = receivedCount === 0 ? 'timed-out' : 'delivered';

    this.recordPacket({
      protocol: 'ICMP',
      srcNodeId,
      dstNodeId: dstNode.id,
      srcIp,
      dstIp: resolvedIp,
      srcMac: srcIface?.mac ?? makeMac(10),
      dstMac: this.getPrimaryInterface(dstNode.id)?.mac ?? makeMac(200),
      sizeBytes: 64,
      ttl: 64,
      summary: `ICMP Echo Request/Reply ${srcIp} <-> ${resolvedIp} (${receivedCount}/${count} ok, ${actualLossPct}% loss)`,
      deliveryStatus,
      headers: { type: 8, code: 0, count, received: receivedCount, hops: path.length - 1 },
      payloadPreview:
        receivedCount === count
          ? `64 bytes ICMP echo delivered (${receivedCount}/${count})`
          : `Degraded ICMP delivery (${receivedCount}/${count}, ${actualLossPct}% synthetic loss)`,
    });

    const avg =
      rttList.length > 0
        ? Number((rttList.reduce((a, b) => a + b, 0) / rttList.length).toFixed(1))
        : null;
    lines.push(`--- ${target} ping statistics ---`);
    lines.push(
      `${count} packets transmitted, ${receivedCount} received, ${actualLossPct}% packet loss${
        avg !== null ? `, avg=${avg} ms` : ''
      }`,
    );

    return {
      ok: receivedCount === count,
      targetHost: target,
      resolvedIp,
      transmitted: count,
      received: receivedCount,
      lossPercent: actualLossPct,
      avgLatencyMs: avg,
      lines,
      reason:
        receivedCount < count
          ? `Synthetic packet loss (${actualLossPct}%) or latency (${addedLatency}ms) fault active`
          : undefined,
    };
  }

  public traceroute(srcNodeId: string, target: string): TracerouteResult {
    const pingCheck = this.ping(srcNodeId, target, 1);
    const resolvedIp = pingCheck.resolvedIp;
    if (!pingCheck.ok || !resolvedIp) {
      return {
        ok: false,
        targetHost: target,
        resolvedIp,
        hops: [],
        lines: [`traceroute to ${target}: failed — ${pingCheck.reason ?? 'unreachable'}`],
        reason: pingCheck.reason,
      };
    }

    const dstNode = this.nodes.find((n) =>
      n.interfaces.some((i) => i.up && i.ipAddress === resolvedIp),
    );
    if (!dstNode) {
      return {
        ok: false,
        targetHost: target,
        resolvedIp,
        hops: [],
        lines: [`traceroute: ${resolvedIp} not found`],
      };
    }

    const path = this.findPhysicalPath(srcNodeId, dstNode.id) ?? [];
    const l3Nodes = path.filter((n) => n.id !== srcNodeId && n.kind !== 'switch');
    const hops: TracerouteHop[] = l3Nodes.map((node, idx) => ({
      hop: idx + 1,
      nodeId: node.id,
      label: node.label,
      ip: this.getPrimaryIp(node.id) ?? '0.0.0.0',
      rttMs: Number(((idx + 1) * 2.4).toFixed(1)),
    }));

    const lines = [
      `traceroute to ${target} (${resolvedIp}), 30 hops max (synthetic L3 path)`,
      ...hops.map((h) => ` ${h.hop}  ${h.label} (${h.ip})  ${h.rttMs} ms`),
    ];

    return { ok: true, targetHost: target, resolvedIp, hops, lines };
  }

  public sendSyntheticProbe(
    srcNodeId: string,
    dstNodeId: string,
    protocol: 'TCP' | 'UDP' | 'IPv6',
  ): { ok: boolean; packet: SyntheticPacketRecord; message: string } {
    const srcNode = this.nodes.find((n) => n.id === srcNodeId);
    const dstNode = this.nodes.find((n) => n.id === dstNodeId);
    const srcIface = this.getPrimaryInterface(srcNodeId);
    const dstIface = this.getPrimaryInterface(dstNodeId);

    const srcIp =
      protocol === 'IPv6'
        ? srcIface?.ipv6Address ?? 'fd10:10::10'
        : srcIface?.ipAddress ?? '10.10.0.10';
    const dstIp =
      protocol === 'IPv6'
        ? dstIface?.ipv6Address ?? 'fd10:10::20'
        : dstIface?.ipAddress ?? '10.10.0.20';

    const path = srcNode && dstNode ? this.findPhysicalPath(srcNodeId, dstNodeId) : null;
    const fw =
      dstNode && (protocol === 'TCP' || protocol === 'UDP')
        ? this.evaluateFirewall(dstNode, protocol, srcIp, dstIp)
        : { allowed: true };

    const status: PacketDeliveryStatus = !path
      ? 'unreachable'
      : !fw.allowed
        ? 'dropped-firewall'
        : 'delivered';

    const pkt = this.recordPacket({
      protocol,
      srcNodeId,
      dstNodeId,
      srcIp,
      dstIp,
      srcMac: srcIface?.mac ?? makeMac(10),
      dstMac: dstIface?.mac ?? makeMac(200),
      sizeBytes: protocol === 'TCP' ? 128 : protocol === 'IPv6' ? 96 : 84,
      ttl: 64,
      summary: `Synthetic ${protocol} Probe ${srcNode?.label ?? srcNodeId} -> ${dstNode?.label ?? dstNodeId} (${status})`,
      deliveryStatus: status,
      headers:
        protocol === 'TCP'
          ? { srcPort: 49210, dstPort: 443, flags: 'SYN' }
          : protocol === 'UDP'
            ? { srcPort: 51420, dstPort: 5353, length: 56 }
            : { version: 6, nextHeader: 58, hopLimit: 64 },
      payloadPreview: `Educational synthetic ${protocol} frame (${status})`,
    });

    return {
      ok: status === 'delivered',
      packet: pkt,
      message: pkt.summary,
    };
  }

  public getSubnetSummary(ip: string, prefixLength: number) {
    return computeSubnetInfo(ip, prefixLength);
  }

  public exportTopology(name: string): SavedNetworkTopology {
    this.itemSeq += 1;
    return {
      id: `topo-${Date.now().toString(36)}-${this.itemSeq}`,
      name: name.trim() || 'Custom Topology',
      savedAtIso: new Date().toISOString(),
      nodes: this.listNodes(),
      links: this.listLinks(),
    };
  }

  public importTopology(topo: SavedNetworkTopology): void {
    this.nodes = topo.nodes.map((n) => ({
      ...n,
      interfaces: n.interfaces.map((i) => ({ ...i })),
      routes: n.routes.map((r) => ({ ...r })),
      firewallRules: n.firewallRules.map((f) => ({ ...f })),
      dnsRecords: n.dnsRecords ? n.dnsRecords.map((d) => ({ ...d })) : undefined,
      dhcpPool: n.dhcpPool ? { ...n.dhcpPool } : undefined,
    }));
    this.links = topo.links.map((l) => ({ ...l }));
    this.packets = [];
  }

  public importFullSnapshot(
    snapshot: NetworkEngineSnapshot & {
      faultConfig?: { packetLossPercent: number; addedLatencyMs: number };
    },
  ): void {
    this.topologyId = snapshot.topologyId;
    this.nodes = snapshot.nodes.map((n) => ({
      ...n,
      interfaces: n.interfaces.map((i) => ({ ...i })),
      routes: n.routes.map((r) => ({ ...r })),
      firewallRules: n.firewallRules.map((f) => ({ ...f })),
      dnsRecords: n.dnsRecords ? n.dnsRecords.map((d) => ({ ...d })) : undefined,
      dhcpPool: n.dhcpPool ? { ...n.dhcpPool } : undefined,
    }));
    this.links = snapshot.links.map((l) => ({ ...l }));
    this.packets = snapshot.packets.map((p) => ({ ...p }));
    this.faultPacketLossPercent = snapshot.faultConfig?.packetLossPercent ?? 0;
    this.faultAddedLatencyMs = snapshot.faultConfig?.addedLatencyMs ?? 0;
  }

  private buildArpCache(): Array<{ ip: string; mac: string; interfaceName: string; nodeId: string }> {
    const out: Array<{ ip: string; mac: string; interfaceName: string; nodeId: string }> = [];
    for (const node of this.nodes) {
      for (const iface of node.interfaces) {
        if (iface.up && iface.name !== 'lo') {
          out.push({
            ip: iface.ipAddress,
            mac: iface.mac,
            interfaceName: iface.name,
            nodeId: node.id,
          });
        }
      }
    }
    return out;
  }

  private recordPacket(
    partial: Omit<SyntheticPacketRecord, 'id' | 'sequence' | 'timestampIso' | 'synthetic'>,
  ): SyntheticPacketRecord {
    this.packetSeq += 1;
    const pkt: SyntheticPacketRecord = {
      ...partial,
      id: `pkt-${this.packetSeq}`,
      sequence: this.packetSeq,
      timestampIso: new Date().toISOString(),
      synthetic: true,
    };
    this.packets = [pkt, ...this.packets].slice(0, MAX_PACKETS);
    return pkt;
  }
}
