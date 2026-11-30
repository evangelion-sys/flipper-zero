import type {
  SimulationEventPayloadMap,
  SimulationEventType,
} from '@/core/simulation/types';
import type {
  VirtualNotification,
  VirtualOSAppId,
  VirtualOSSettings,
  VirtualOSWindowState,
  VirtualProcess,
  VirtualService,
  VirtualServiceName,
  VirtualUserName,
  VirtualVfsBridge,
  WindowManagerState,
} from '@/core/virtual-os/core/types';
import { PackageRegistry } from '@/core/virtual-os/applications/PackageRegistry';
import { WindowManager } from '@/core/virtual-os/desktop/WindowManager';
import { FileSystemAdapter } from '@/core/virtual-os/filesystem/FileSystemAdapter';
import { ResourceMonitor } from '@/core/virtual-os/monitoring/ResourceMonitor';
import { NetworkEngine } from '@/core/virtual-os/networking/NetworkEngine';
import type { SampleTopologyId } from '@/core/virtual-os/networking/NetworkTypes';
import { ProcessManager } from '@/core/virtual-os/processes/ProcessManager';
import { ServiceManager } from '@/core/virtual-os/services/ServiceManager';
import { VirtualShell } from '@/core/virtual-os/terminal/VirtualShell';
import { WifiLabEngine } from '@/core/virtual-os/wireless/WifiLabEngine';

export const DEFAULT_VIRTUAL_OS_SETTINGS: VirtualOSSettings = {
  hostname: 'flipper-one-sim',
  wallpaper: 'obsidian-grid',
  brightness: 100,
  accentColor: 'emerald',
  fontScale: 'standard',
  clockOffsetMinutes: 0,
  soundEffects: false,
};

type SimulationEmitterFn = <K extends SimulationEventType>(
  type: K,
  payload: SimulationEventPayloadMap[K],
) => void;

export class VirtualOSKernel {
  public readonly fs: FileSystemAdapter;
  public readonly processes: ProcessManager;
  public readonly services: ServiceManager;
  public readonly monitor: ResourceMonitor;
  public readonly packages: PackageRegistry;
  public readonly windows: WindowManager;
  public readonly shell: VirtualShell;
  public readonly network: NetworkEngine;
  public readonly wifi: WifiLabEngine;

  private activeUser: VirtualUserName = 'user';
  private cwd = '/home/user';
  private settings: VirtualOSSettings = { ...DEFAULT_VIRTUAL_OS_SETTINGS };
  private notifications: VirtualNotification[] = [];
  private bootTimeMs = Date.now();
  private tickCounter = 0;
  private notifSeq = 0;
  private executedCommands: string[] = [];
  private simSessionId = 'virtual-os-local';
  private simEmitter: SimulationEmitterFn | null = null;

  constructor(options?: { vfsBridge?: VirtualVfsBridge }) {
    this.fs = new FileSystemAdapter(options?.vfsBridge);
    this.processes = new ProcessManager();
    this.services = new ServiceManager();
    this.monitor = new ResourceMonitor();
    this.packages = new PackageRegistry();
    this.windows = new WindowManager();
    this.shell = new VirtualShell();
    this.network = new NetworkEngine();
    this.wifi = new WifiLabEngine();

    this.bootKernelState();
  }

  private bootKernelState(): void {
    this.bootTimeMs = Date.now();
    this.notifications = [
      {
        id: 'notif-boot',
        title: 'Flipper One Virtual OS Ready',
        detail: 'Browser-isolated environment initialized; /mnt/flipper-vfs synchronized.',
        level: 'info',
        timestampMs: this.bootTimeMs,
        read: false,
      },
    ];
    this.syncNetworkServices();
    this.sampleTelemetry();
  }

  public resetAll(): void {
    this.activeUser = 'user';
    this.cwd = '/home/user';
    this.executedCommands = [];
    this.fs.resetTree();
    this.processes.reset();
    this.services.reset();
    this.monitor.reset();
    this.packages.reset();
    this.windows.reset();
    this.shell.reset();
    this.network.loadSampleTopology('campus-lan');
    this.wifi.reset();
    this.bootKernelState();
  }

  public attachSimulationEmitter(
    sessionId: string,
    emitter: SimulationEmitterFn | null,
  ): void {
    this.simSessionId = sessionId;
    this.simEmitter = emitter;
  }

  public emitKernelEvent<K extends SimulationEventType>(
    type: K,
    payload: SimulationEventPayloadMap[K],
  ): void {
    if (this.simEmitter) {
      this.simEmitter(type, payload);
    }
  }

  public getBootTimeMs(): number {
    return this.bootTimeMs;
  }

  public getActiveUser(): VirtualUserName {
    return this.activeUser;
  }

  public setActiveUser(user: VirtualUserName): void {
    this.activeUser = user;
  }

  public getCwd(): string {
    return this.cwd;
  }

  public setCwd(path: string): void {
    this.cwd = path;
  }

  public getSettings(): VirtualOSSettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<VirtualOSSettings>): VirtualOSSettings {
    this.settings = { ...this.settings, ...patch };
    if (patch.hostname) {
      this.fs.writeFile('/etc/hostname', `${this.settings.hostname}\n`, 'root', false);
    }
    return this.getSettings();
  }

  public getExecutedCommands(): string[] {
    return [...this.executedCommands];
  }

  public listNotifications(): VirtualNotification[] {
    return [...this.notifications];
  }

  public pushNotification(
    title: string,
    detail: string,
    level: VirtualNotification['level'] = 'info',
  ): void {
    this.notifSeq += 1;
    this.notifications = [
      {
        id: `notif-${this.notifSeq}`,
        title,
        detail,
        level,
        timestampMs: Date.now(),
        read: false,
      },
      ...this.notifications,
    ].slice(0, 20);
  }

  public markNotificationsRead(): void {
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
  }

  public getWindowManagerState(): WindowManagerState {
    return this.windows.getState();
  }

  public openApp(appId: VirtualOSAppId): {
    ok: boolean;
    window?: VirtualOSWindowState;
    error?: string;
  } {
    const res = this.windows.openApp(appId);
    if (!res.ok || !res.window) return res;

    if (!res.reused) {
      const proc = this.processes.startProcess({
        name: appId,
        command: `/usr/bin/flipper-app --${appId}`,
        user: this.activeUser,
        linkedAppId: appId,
        linkedWindowId: res.window.windowId,
      });
      this.emitKernelEvent('os:process-started', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        pid: proc.pid,
        name: proc.name,
        owner: proc.user,
      });
      this.emitKernelEvent('os:app-opened', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        appId,
        windowId: res.window.windowId,
        title: res.window.title,
      });
    } else {
      this.emitKernelEvent('os:window-focused', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        appId,
        windowId: res.window.windowId,
      });
    }

    return res;
  }

  public closeWindow(windowId: string): void {
    const closed = this.windows.closeWindow(windowId);
    if (!closed) return;
    const stopped = this.processes.stopByWindowId(windowId);
    if (stopped) {
      this.emitKernelEvent('os:process-stopped', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        pid: stopped.pid,
        name: stopped.name,
        reason: 'window-closed',
      });
    }
    this.emitKernelEvent('os:app-closed', {
      sessionId: this.simSessionId,
      deviceId: 'flipper-one',
      appId: closed.appId,
      windowId: closed.windowId,
    });
  }

  public focusWindow(windowId: string): void {
    const focused = this.windows.focusWindow(windowId);
    if (focused) {
      this.emitKernelEvent('os:window-focused', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        appId: focused.appId,
        windowId: focused.windowId,
      });
    }
  }

  public stopProcess(pid: number): {
    ok: boolean;
    stopped?: VirtualProcess;
    error?: string;
  } {
    const res = this.processes.stopProcess(pid);
    if (res.ok && res.stopped) {
      if (res.stopped.linkedWindowId) {
        this.windows.closeWindow(res.stopped.linkedWindowId);
      }
      this.emitKernelEvent('os:process-stopped', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        pid: res.stopped.pid,
        name: res.stopped.name,
        reason: 'sigterm',
      });
    }
    return res;
  }

  public controlService(
    name: VirtualServiceName,
    action: 'start' | 'stop' | 'restart',
  ): { ok: boolean; service?: VirtualService; error?: string } {
    const res = this.services.controlService(name, action);
    if (res.ok && res.service) {
      this.syncNetworkServices();
      this.emitKernelEvent('os:service-changed', {
        sessionId: this.simSessionId,
        deviceId: 'flipper-one',
        serviceName: res.service.name,
        status: res.service.status,
        action,
      });
      this.pushNotification(
        `Service ${res.service.name}`,
        `Transitioned to ${res.service.status} (${action})`,
        res.service.status === 'active' ? 'success' : 'warn',
      );
    }
    return res;
  }

  public syncNetworkServices(): void {
    this.network.setServiceStates({
      networking: this.services.isServiceActive('networking'),
      dns: this.services.isServiceActive('dns-resolver'),
      dhcp: this.services.isServiceActive('dhcp-client'),
      firewall: this.services.isServiceActive('firewall'),
    });
  }

  public notifyFileChange(
    path: string,
    action: 'created' | 'updated' | 'deleted' | 'chmod' | 'chown',
  ): void {
    this.emitKernelEvent('os:file-modified', {
      sessionId: this.simSessionId,
      deviceId: 'flipper-one',
      path,
      action,
      actor: this.activeUser,
    });
  }

  public executeShellCommand(rawCommand: string) {
    const entry = this.shell.execute(rawCommand, this);
    if (entry.command) {
      this.executedCommands.push(entry.command.split(' ')[0]);
      if (this.executedCommands.length > 50) {
        this.executedCommands = this.executedCommands.slice(-50);
      }
    }
    this.emitKernelEvent('os:command-executed', {
      sessionId: this.simSessionId,
      deviceId: 'flipper-one',
      command: entry.command,
      exitCode: entry.exitCode,
      cwd: this.cwd,
      summary: entry.output.slice(0, 120) || `exit ${entry.exitCode}`,
    });
    return entry;
  }

  public loadTopology(id: SampleTopologyId): void {
    this.network.loadSampleTopology(id);
    this.emitKernelEvent('net:connection-changed', {
      sessionId: this.simSessionId,
      deviceId: 'flipper-one',
      kind: 'topology-link',
      summary: `Loaded sample topology '${id}'`,
      connected: true,
    });
  }

  public sampleTelemetry(): void {
    this.tickCounter += 1;
    this.processes.jitterSample(this.tickCounter);
    const procs = this.processes.listProcesses();
    const cpuSum = procs.reduce((acc, p) => acc + p.cpuPercent, 0);
    const memSum = procs.reduce((acc, p) => acc + p.memoryMb, 0);
    const storage = this.fs.getStorageUsage();

    this.monitor.recordSample({
      processCpuSum: cpuSum,
      processMemorySumMb: memSum,
      storageUsedBytes: storage.usedBytes,
      storageTotalBytes: storage.totalBytes,
      processCount: procs.length,
      activeServiceCount: this.services
        .listServices()
        .filter((s) => s.status === 'active').length,
      packetCount: this.network.listPackets().length,
    });
  }

  public exportKernelSnapshot(): VirtualOSKernelSnapshot {
    return {
      activeUser: this.activeUser,
      cwd: this.cwd,
      settings: { ...this.settings },
      executedCommands: [...this.executedCommands],
      fsEntries: this.fs.exportEntriesSnapshot(),
      services: this.services.exportServicesSnapshot(),
      network: {
        ...this.network.getSnapshot(),
        faultConfig: this.network.getFaultConfig(),
      },
      wifi: this.wifi.getSnapshot(),
    };
  }

  public importKernelSnapshot(snap: VirtualOSKernelSnapshot): void {
    this.activeUser = snap.activeUser;
    this.cwd = snap.cwd;
    this.settings = { ...snap.settings };
    this.executedCommands = [...snap.executedCommands];
    this.fs.importEntriesSnapshot(snap.fsEntries);
    this.services.importServicesSnapshot(snap.services);
    this.network.importFullSnapshot(snap.network);
    this.wifi.importSnapshot(snap.wifi);
    this.syncNetworkServices();
    this.sampleTelemetry();
  }
}

export interface VirtualOSKernelSnapshot {
  activeUser: VirtualUserName;
  cwd: string;
  settings: VirtualOSSettings;
  executedCommands: string[];
  fsEntries: ReturnType<FileSystemAdapter['exportEntriesSnapshot']>;
  services: ReturnType<ServiceManager['exportServicesSnapshot']>;
  network: ReturnType<NetworkEngine['getSnapshot']> & {
    faultConfig?: { packetLossPercent: number; addedLatencyMs: number };
  };
  wifi: ReturnType<WifiLabEngine['getSnapshot']>;
}
