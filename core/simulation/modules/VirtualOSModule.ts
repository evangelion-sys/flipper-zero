import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type {
  SimulationContext,
  SimulationModuleDescriptor,
} from '@/core/simulation/types';
import { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import type {
  VirtualOSAppId,
  VirtualOSSettings,
  VirtualServiceName,
  VirtualUserName,
} from '@/core/virtual-os/core/types';
import type { SampleTopologyId } from '@/core/virtual-os/networking/NetworkTypes';

export interface VirtualOSModuleState extends Record<string, unknown> {
  hostname: string;
  activeUser: VirtualUserName;
  cwd: string;
  openWindowCount: number;
  runningProcessCount: number;
  activeServiceCount: number;
  packetCount: number;
  topologyId: SampleTopologyId;
  connectedWifiSsid: string | null;
  isolationMode: 'browser-isolated-synthetic';
  telemetryTick: number;
}

const MONITOR_TASK_ID = 'virtual-os-monitor-tick';

export class VirtualOSModule extends BaseSimulationModule<VirtualOSModuleState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'virtual-os-network',
    name: 'Flipper One Virtual OS & Network Laboratory Module',
    version: '1.0.0',
    description:
      'Controlled Linux-inspired desktop environment, allowlisted virtual shell, synthetic network topology, packet analyzer, and 802.11 education lab.',
    supportedDevices: ['flipper-one'],
    requiredCapabilities: ['linux-desktop', 'terminal', 'network-management'],
    requiredPeripherals: ['display', 'storage'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private kernel: VirtualOSKernel | null = null;
  private telemetryTick = 0;

  protected onInitialize(context: SimulationContext): void {
    this.telemetryTick = 0;
    this.kernel = new VirtualOSKernel({
      vfsBridge: {
        readNodes: () => context.peripherals.storage.getState().nodes,
        writeNodes: () => {
          // Store bridge sync handles Zustand/localStorage persistence
        },
      },
    });
    this.kernel.attachSimulationEmitter(context.sessionId, (type, payload) => {
      context.emit(type, payload);
    });
    this.syncDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    context.scheduleInterval(MONITOR_TASK_ID, 1000, () => {
      if (!this.kernel) return;
      this.telemetryTick += 1;
      this.kernel.sampleTelemetry();
      this.syncDisplay(context);
    });
    context.log('info', 'Flipper One Virtual OS & Network module started (browser-isolated).');
    this.syncDisplay(context);
  }

  protected onPause(context: SimulationContext): void {
    context.cancelTask(MONITOR_TASK_ID);
    this.syncDisplay(context);
  }

  protected onResume(context: SimulationContext): void {
    context.scheduleInterval(MONITOR_TASK_ID, 1000, () => {
      if (!this.kernel) return;
      this.telemetryTick += 1;
      this.kernel.sampleTelemetry();
      this.syncDisplay(context);
    });
    this.syncDisplay(context);
  }

  protected onStop(context: SimulationContext): void {
    context.cancelTask(MONITOR_TASK_ID);
    this.syncDisplay(context);
  }

  protected onReset(context: SimulationContext): void {
    context.cancelTask(MONITOR_TASK_ID);
    this.telemetryTick = 0;
    this.kernel?.resetAll();
    this.syncDisplay(context);
  }

  protected onDispose(context: SimulationContext): void {
    context.cancelTask(MONITOR_TASK_ID);
    this.kernel?.attachSimulationEmitter(context.sessionId, null);
    this.kernel = null;
  }

  public getKernel(): VirtualOSKernel | null {
    return this.kernel;
  }

  public triggerAction(action: string, payload?: Record<string, unknown>): void {
    if (!this.context || !this.kernel) return;

    if (action === 'run-command' && typeof payload?.command === 'string') {
      this.kernel.executeShellCommand(payload.command);
    } else if (action === 'open-app' && typeof payload?.appId === 'string') {
      this.kernel.openApp(payload.appId as VirtualOSAppId);
    } else if (action === 'close-window' && typeof payload?.windowId === 'string') {
      this.kernel.closeWindow(payload.windowId);
    } else if (
      action === 'control-service' &&
      typeof payload?.serviceName === 'string' &&
      (payload?.control === 'start' || payload?.control === 'stop' || payload?.control === 'restart')
    ) {
      this.kernel.controlService(payload.serviceName as VirtualServiceName, payload.control);
    } else if (action === 'load-topology' && typeof payload?.topologyId === 'string') {
      this.kernel.loadTopology(payload.topologyId as SampleTopologyId);
    } else if (action === 'ping' && typeof payload?.target === 'string') {
      this.kernel.network.ping('node-flipper-one', payload.target, 3, this.context.sessionId);
      const latest = this.kernel.network.listPackets()[0];
      if (latest) {
        this.context.emit('net:packet-generated', {
          sessionId: this.context.sessionId,
          deviceId: 'flipper-one',
          packetId: latest.id,
          protocol: latest.protocol,
          srcIp: latest.srcIp,
          dstIp: latest.dstIp,
          synthetic: true,
        });
        this.context.emit('net:packet-delivered', {
          sessionId: this.context.sessionId,
          deviceId: 'flipper-one',
          packetId: latest.id,
          protocol: latest.protocol,
          status: latest.deliveryStatus,
          latencyMs: 2,
        });
      }
    } else if (action === 'wifi-connect' && typeof payload?.apId === 'string') {
      this.kernel.wifi.connectClient(payload.apId);
    } else if (action === 'update-settings' && payload?.settings && typeof payload.settings === 'object') {
      this.kernel.updateSettings(payload.settings as Partial<VirtualOSSettings>);
    } else if (action === 'sample-telemetry') {
      this.telemetryTick += 1;
      this.kernel.sampleTelemetry();
    } else if (
      action === 'relay-event' &&
      typeof payload?.eventType === 'string' &&
      payload?.eventPayload &&
      typeof payload.eventPayload === 'object'
    ) {
      const evType = payload.eventType as Parameters<SimulationContext['emit']>[0];
      const evPayload = {
        ...(payload.eventPayload as Record<string, unknown>),
        sessionId: this.context.sessionId,
      } as Parameters<SimulationContext['emit']>[1];
      this.context.emit(evType, evPayload);
    }

    this.syncDisplay(this.context);
  }

  public getState(): VirtualOSModuleState {
    if (!this.kernel) {
      return {
        hostname: 'flipper-one-sim',
        activeUser: 'user',
        cwd: '/home/user',
        openWindowCount: 0,
        runningProcessCount: 0,
        activeServiceCount: 0,
        packetCount: 0,
        topologyId: 'campus-lan',
        connectedWifiSsid: null,
        isolationMode: 'browser-isolated-synthetic',
        telemetryTick: this.telemetryTick,
      };
    }

    const wifiSnap = this.kernel.wifi.getSnapshot();
    const connectedAp = wifiSnap.accessPoints.find((a) => a.id === wifiSnap.connectedApId);

    return {
      hostname: this.kernel.getSettings().hostname,
      activeUser: this.kernel.getActiveUser(),
      cwd: this.kernel.getCwd(),
      openWindowCount: this.kernel.getWindowManagerState().windows.length,
      runningProcessCount: this.kernel.processes.listProcesses().length,
      activeServiceCount: this.kernel.services
        .listServices()
        .filter((s) => s.status === 'active').length,
      packetCount: this.kernel.network.listPackets().length,
      topologyId: this.kernel.network.getActiveTopologyId(),
      connectedWifiSsid: connectedAp?.ssid ?? null,
      isolationMode: 'browser-isolated-synthetic',
      telemetryTick: this.telemetryTick,
    };
  }

  private syncDisplay(context: SimulationContext): void {
    if (!this.kernel) return;
    const settings = this.kernel.getSettings();
    const wm = this.kernel.getWindowManagerState();
    const netCount = this.kernel.network.listNodes().length;
    const pktCount = this.kernel.network.listPackets().length;
    const latestSample = this.kernel.monitor.getLatest();
    context.peripherals.display.writeScreen(`OS: ${settings.hostname}`, [
      `USER: ${this.kernel.getActiveUser()} | CWD: ${this.kernel.getCwd()}`,
      `WINDOWS: ${wm.windows.length} OPEN | PROCS: ${this.kernel.processes.listProcesses().length}`,
      `NET NODES: ${netCount} | PACKETS: ${pktCount}`,
      `CPU: ${latestSample?.cpuPercent ?? 0}% | MEM: ${latestSample?.memoryUsedMb ?? 0}M`,
    ]);
  }
}
