import { z } from 'zod';
import { DeviceIdSchema, SimulationModeSchema } from '@/core/simulation/types';
import { VirtualOSSettingsSchema } from '@/core/virtual-os/core/types';
import { SavedNetworkTopologySchema } from '@/core/virtual-os/networking/NetworkTypes';

export const PLATFORM_SNAPSHOT_SCHEMA_VERSION = 1 as const;

export const SnapshotKindSchema = z.enum(['initial', 'checkpoint', 'current']);
export type SnapshotKind = z.infer<typeof SnapshotKindSchema>;

export const SnapshotScopeSchema = z.enum(['scenario', 'sandbox']);
export type SnapshotScope = z.infer<typeof SnapshotScopeSchema>;

export const RecordedActionSchema = z.object({
  sequence: z.number().int().positive(),
  timestampMs: z.number().nonnegative(),
  targetType: z.enum(['module', 'kernel-command', 'kernel-service', 'kernel-fs', 'kernel-network', 'fault']),
  targetId: z.string().min(1),
  action: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type RecordedAction = z.infer<typeof RecordedActionSchema>;

export const SessionSnapshotSummarySchema = z.object({
  sessionId: z.string().min(1),
  moduleId: z.string().min(1),
  moduleName: z.string().min(1),
  deviceId: DeviceIdSchema,
  lifecycleState: z.string(),
  mode: SimulationModeSchema,
  seed: z.number().int(),
  virtualTimeMs: z.number().nonnegative(),
  tickCount: z.number().int().nonnegative(),
  moduleState: z.record(z.string(), z.unknown()),
  displayTitle: z.string(),
  displayLines: z.array(z.string()),
  gpioPins: z.record(
    z.string(),
    z.object({
      id: z.string(),
      mode: z.string(),
      level: z.enum(['HIGH', 'LOW']),
    }),
  ),
});

export type SessionSnapshotSummary = z.infer<typeof SessionSnapshotSummarySchema>;

const PosixFsEntrySchema = z.object({
  path: z.string(),
  name: z.string(),
  kind: z.enum(['dir', 'file']),
  owner: z.enum(['user', 'root']),
  group: z.string(),
  mode: z.number().int(),
  sizeBytes: z.number().int().nonnegative(),
  updatedAt: z.string(),
  content: z.string().optional(),
  readOnlySystem: z.boolean().optional(),
  mountBacked: z.boolean().optional(),
  vfsNodeId: z.string().optional(),
});

const VirtualServiceSchema = z.object({
  name: z.enum(['networking', 'dhcp-client', 'dns-resolver', 'firewall', 'bluetooth', 'wifi-edu', 'syslog']),
  description: z.string(),
  status: z.enum(['active', 'inactive', 'restarting']),
  enabled: z.boolean(),
  pid: z.number().int().nullable(),
  lastChangedAtMs: z.number().nonnegative(),
});

export const VirtualOSKernelSnapshotSchema = z.object({
  activeUser: z.enum(['user', 'root']),
  cwd: z.string(),
  settings: VirtualOSSettingsSchema,
  executedCommands: z.array(z.string()),
  fsEntries: z.array(PosixFsEntrySchema),
  services: z.array(VirtualServiceSchema),
  network: z.object({
    topologyId: z.enum(['campus-lan', 'routed-wan', 'fault-subnet', 'fault-firewall']),
    nodes: SavedNetworkTopologySchema.shape.nodes,
    links: SavedNetworkTopologySchema.shape.links,
    packets: z.array(z.record(z.string(), z.unknown())),
    arpCache: z.array(
      z.object({
        ip: z.string(),
        mac: z.string(),
        interfaceName: z.string(),
        nodeId: z.string(),
      }),
    ),
    faultConfig: z
      .object({
        packetLossPercent: z.number().min(0).max(100),
        addedLatencyMs: z.number().min(0).max(2000),
      })
      .optional(),
  }),
  wifi: z.object({
    accessPoints: z.array(
      z.object({
        id: z.string(),
        ssid: z.string(),
        bssid: z.string(),
        band: z.enum(['2.4 GHz', '5 GHz']),
        channel: z.number().int(),
        security: z.enum(['WPA2-PSK (Lab)', 'WPA3-SAE (Lab)', 'Open (Guest Lab)']),
        rssiDbm: z.number(),
        beaconIntervalMs: z.number(),
        channelWidthMhz: z.union([z.literal(20), z.literal(40), z.literal(80)]),
        educationalNote: z.string(),
      }),
    ),
    selectedApId: z.string(),
    connectedApId: z.string().nullable(),
    associationTimeline: z.array(
      z.object({
        step: z.number().int(),
        phase: z.enum(['Probe', 'Auth', 'Assoc', '4-Way Handshake', 'Connected']),
        detail: z.string(),
      }),
    ),
  }),
});

export const PlatformSnapshotSchema = z.object({
  schemaVersion: z.literal(PLATFORM_SNAPSHOT_SCHEMA_VERSION),
  id: z.string().min(1),
  label: z.string().min(1).max(120),
  kind: SnapshotKindSchema,
  scope: SnapshotScopeSchema,
  scopeId: z.string().min(1),
  deviceId: DeviceIdSchema,
  createdAtMs: z.number().nonnegative(),
  sessions: z.array(SessionSnapshotSummarySchema),
  kernel: VirtualOSKernelSnapshotSchema.optional(),
  activeFaultIds: z.array(z.string()),
  actionTrace: z.array(RecordedActionSchema).max(400),
  scenarioMeta: z
    .object({
      status: z.string(),
      completedTaskIds: z.array(z.string()),
      failedTaskIds: z.array(z.string()),
    })
    .optional(),
});

export type PlatformSnapshot = z.infer<typeof PlatformSnapshotSchema>;

export interface SnapshotDiffItem {
  area: 'module' | 'gpio' | 'os-service' | 'os-file' | 'network' | 'fault' | 'scenario';
  target: string;
  field: string;
  before: string;
  after: string;
}
