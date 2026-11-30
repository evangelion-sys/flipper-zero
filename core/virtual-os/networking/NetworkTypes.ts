import { z } from 'zod';

export type NetworkNodeKind =
  | 'flipper-one'
  | 'host'
  | 'router'
  | 'switch'
  | 'dns-server'
  | 'dhcp-server'
  | 'server'
  | 'wifi-ap';

export type SampleTopologyId =
  | 'campus-lan'
  | 'routed-wan'
  | 'fault-subnet'
  | 'fault-firewall';

export type SyntheticPacketProtocol =
  | 'ICMP'
  | 'DNS'
  | 'DHCP'
  | 'ARP'
  | 'TCP'
  | 'UDP'
  | 'IPv6';

export type PacketDeliveryStatus =
  | 'delivered'
  | 'dropped-firewall'
  | 'unreachable'
  | 'timed-out';

export const VirtualInterfaceSchema = z.object({
  name: z.string().min(1),
  kind: z.enum(['ethernet', 'wifi', 'usb', 'loopback']),
  mac: z.string(),
  ipAddress: z.string(),
  prefixLength: z.number().int().min(1).max(32),
  gateway: z.string(),
  ipv6Address: z.string(),
  dhcpEnabled: z.boolean(),
  up: z.boolean(),
});
export type VirtualInterface = z.infer<typeof VirtualInterfaceSchema>;

export const VirtualRouteEntrySchema = z.object({
  id: z.string(),
  destinationCidr: z.string(),
  nextHop: z.string(),
  interfaceName: z.string(),
  metric: z.number().int().nonnegative(),
});
export type VirtualRouteEntry = z.infer<typeof VirtualRouteEntrySchema>;

export const VirtualFirewallRuleSchema = z.object({
  id: z.string(),
  direction: z.enum(['inbound', 'outbound']),
  action: z.enum(['allow', 'deny']),
  protocol: z.enum(['ANY', 'ICMP', 'TCP', 'UDP', 'DNS']),
  srcCidr: z.string(),
  dstCidr: z.string(),
  enabled: z.boolean(),
  note: z.string(),
});
export type VirtualFirewallRule = z.infer<typeof VirtualFirewallRuleSchema>;

export const DnsRecordSchema = z.object({
  id: z.string(),
  hostname: z.string().min(1),
  type: z.enum(['A', 'AAAA']),
  value: z.string().min(1),
  ttlSec: z.number().int().positive(),
});
export type DnsRecord = z.infer<typeof DnsRecordSchema>;

export const VirtualNetworkNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  hostname: z.string().min(1),
  kind: z.enum([
    'flipper-one',
    'host',
    'router',
    'switch',
    'dns-server',
    'dhcp-server',
    'server',
    'wifi-ap',
  ]),
  x: z.number(),
  y: z.number(),
  interfaces: z.array(VirtualInterfaceSchema),
  routes: z.array(VirtualRouteEntrySchema),
  firewallRules: z.array(VirtualFirewallRuleSchema),
  dnsRecords: z.array(DnsRecordSchema).optional(),
  dhcpPool: z
    .object({
      subnetPrefix: z.string(),
      prefixLength: z.number().int().min(1).max(30),
      gateway: z.string(),
      startHost: z.number().int().min(2).max(250),
      endHost: z.number().int().min(2).max(254),
      dnsServer: z.string(),
    })
    .optional(),
});
export type VirtualNetworkNode = z.infer<typeof VirtualNetworkNodeSchema>;

export const VirtualNetworkLinkSchema = z.object({
  id: z.string().min(1),
  nodeAId: z.string().min(1),
  ifaceAName: z.string().min(1),
  nodeBId: z.string().min(1),
  ifaceBName: z.string().min(1),
  up: z.boolean(),
  latencyMs: z.number().nonnegative(),
  kind: z.enum(['ethernet', 'wifi', 'wan']),
});
export type VirtualNetworkLink = z.infer<typeof VirtualNetworkLinkSchema>;

export interface SyntheticPacketRecord {
  id: string;
  sequence: number;
  timestampIso: string;
  protocol: SyntheticPacketProtocol;
  srcNodeId: string;
  dstNodeId: string;
  srcIp: string;
  dstIp: string;
  srcMac: string;
  dstMac: string;
  sizeBytes: number;
  ttl: number;
  summary: string;
  deliveryStatus: PacketDeliveryStatus;
  headers: Record<string, string | number | boolean>;
  payloadPreview: string;
  synthetic: true;
}

export interface PingResult {
  ok: boolean;
  targetHost: string;
  resolvedIp: string | null;
  transmitted: number;
  received: number;
  lossPercent: number;
  avgLatencyMs: number | null;
  lines: string[];
  reason?: string;
}

export interface TracerouteHop {
  hop: number;
  nodeId: string;
  label: string;
  ip: string;
  rttMs: number;
}

export interface TracerouteResult {
  ok: boolean;
  targetHost: string;
  resolvedIp: string | null;
  hops: TracerouteHop[];
  lines: string[];
  reason?: string;
}

export const SavedNetworkTopologySchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(64),
  savedAtIso: z.string(),
  nodes: z.array(VirtualNetworkNodeSchema),
  links: z.array(VirtualNetworkLinkSchema),
});
export type SavedNetworkTopology = z.infer<typeof SavedNetworkTopologySchema>;

export interface NetworkEngineSnapshot {
  topologyId: SampleTopologyId;
  nodes: VirtualNetworkNode[];
  links: VirtualNetworkLink[];
  packets: SyntheticPacketRecord[];
  arpCache: Array<{ ip: string; mac: string; interfaceName: string; nodeId: string }>;
}
