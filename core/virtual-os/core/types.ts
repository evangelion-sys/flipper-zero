import { z } from 'zod';
import type { FsNode } from '@/core/filesystem/types';

export type VirtualUserName = 'user' | 'root';

export type VirtualOSAppId =
  | 'terminal'
  | 'file-manager'
  | 'system-monitor'
  | 'network-manager'
  | 'settings'
  | 'app-center'
  | 'documentation'
  | 'hardware-overview'
  | 'bluetooth-manager'
  | 'wifi-lab'
  | 'process-manager'
  | 'system-info';

export interface VirtualOSAppDefinition {
  id: VirtualOSAppId;
  name: string;
  shortName: string;
  description: string;
  category: 'System' | 'Files' | 'Network' | 'Hardware' | 'Docs';
  allowMultipleWindows: boolean;
  defaultWidth: number;
  defaultHeight: number;
}

export interface VirtualOSWindowState {
  windowId: string;
  appId: VirtualOSAppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}

export interface WindowManagerState {
  windows: VirtualOSWindowState[];
  activeWindowId: string | null;
  nextZIndex: number;
  nextSequence: number;
}

export interface VirtualProcess {
  pid: number;
  ppid: number;
  user: VirtualUserName;
  name: string;
  command: string;
  status: 'running' | 'sleeping';
  cpuPercent: number;
  memoryMb: number;
  protectedSystem: boolean;
  linkedAppId?: VirtualOSAppId;
  linkedWindowId?: string;
  startedAtMs: number;
}

export type VirtualServiceName =
  | 'networking'
  | 'dhcp-client'
  | 'dns-resolver'
  | 'firewall'
  | 'bluetooth'
  | 'wifi-edu'
  | 'syslog';

export interface VirtualService {
  name: VirtualServiceName;
  description: string;
  status: 'active' | 'inactive' | 'restarting';
  enabled: boolean;
  pid: number | null;
  lastChangedAtMs: number;
}

export const VirtualWallpaperSchema = z.enum(['obsidian-grid', 'grid-matrix', 'topology-mesh']);
export type VirtualWallpaper = z.infer<typeof VirtualWallpaperSchema>;

export const VirtualOSSettingsSchema = z.object({
  hostname: z.string().min(2).max(32),
  wallpaper: VirtualWallpaperSchema,
  brightness: z.number().min(50).max(120),
  accentColor: z.enum(['emerald', 'cyan', 'slate']),
  fontScale: z.enum(['compact', 'standard', 'large']),
  clockOffsetMinutes: z.number().int().min(-720).max(720),
  soundEffects: z.boolean(),
});

export type VirtualOSSettings = z.infer<typeof VirtualOSSettingsSchema>;

export interface VirtualNotification {
  id: string;
  title: string;
  detail: string;
  level: 'info' | 'warn' | 'success';
  timestampMs: number;
  read: boolean;
}

export interface TelemetrySample {
  timestampMs: number;
  cpuPercent: number;
  memoryUsedMb: number;
  memoryTotalMb: number;
  storageUsedBytes: number;
  storageTotalBytes: number;
  processCount: number;
  activeServiceCount: number;
  packetCount: number;
}

export interface ShellTranscriptEntry {
  id: string;
  prompt: string;
  command: string;
  output: string;
  exitCode: number;
  timestampMs: number;
}

export interface VirtualPackage {
  name: string;
  version: string;
  category: 'Networking' | 'Wireless' | 'Diagnostics' | 'Utilities';
  sizeKb: number;
  summary: string;
  installed: boolean;
  preinstalled: boolean;
  launchAppId?: VirtualOSAppId;
}

export interface VirtualVfsBridge {
  readNodes: () => FsNode[];
  writeNodes: (nodes: FsNode[]) => void;
}
