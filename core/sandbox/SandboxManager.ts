import { z } from 'zod';
import type { DeviceId } from '@/types/device';
import type { SimulationEngine } from '@/core/simulation/core/SimulationEngine';
import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import type { SimulationSessionSnapshot } from '@/core/simulation/types';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import type { VirtualServiceName } from '@/core/virtual-os/core/types';
import type { SampleTopologyId } from '@/core/virtual-os/networking/NetworkTypes';
import { sharedFaultInjector } from '@/core/faults/FaultInjector';
import type { FaultExecutionContext } from '@/core/faults/types';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import type {
  PlatformSnapshot,
  RecordedAction,
  SnapshotDiffItem,
} from '@/core/snapshots/SnapshotSchema';
import { sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import {
  sharedReportGenerator,
  type InvestigationReport,
} from '@/core/diagnostics/InvestigationReportGenerator';
import {
  listArtifactRecords,
  putArtifactRecord,
  STORE_NAMES,
} from '@/core/storage/indexedDbStore';

export type SandboxFixtureId =
  | 'embedded-bringup'
  | 'serial-bus-debug'
  | 'wireless-telemetry'
  | 'linux-net-triage'
  | 'custom-blank';

export interface SandboxFixturePreset {
  id: SandboxFixtureId;
  title: string;
  description: string;
  defaultDeviceId: DeviceId;
  moduleIds: string[];
  usesVirtualOS: boolean;
  initialFaultIds: string[];
}

export const SANDBOX_FIXTURE_PRESETS: readonly SandboxFixturePreset[] = [
  {
    id: 'embedded-bringup',
    title: 'Embedded Circuit & GPIO Bring-Up',
    description:
      'Boots Flipper Zero Electronics Workbench + GPIO Studio + Logic Analyzer with a clean LED starter ready for experimentation.',
    defaultDeviceId: 'flipper-zero',
    moduleIds: ['electronics-workbench', 'electronics-gpio', 'electronics-logic-analyzer'],
    usesVirtualOS: false,
    initialFaultIds: [],
  },
  {
    id: 'serial-bus-debug',
    title: 'Serial & Bus Triage (UART / SPI / I²C)',
    description:
      'Creates isolated UART, SPI, and I²C bus sessions paired with Logic Analyzer for fault injection and protocol decode tests.',
    defaultDeviceId: 'flipper-zero',
    moduleIds: ['electronics-uart', 'electronics-spi', 'electronics-i2c', 'electronics-logic-analyzer'],
    usesVirtualOS: false,
    initialFaultIds: ['fault-uart-baud-mismatch'],
  },
  {
    id: 'wireless-telemetry',
    title: 'Wireless Multi-Protocol Sandbox',
    description:
      'Coordinates Sub-GHz RF, Infrared carrier synthesis, BLE GATT, and NFC/RFID modules inside an isolated Flipper Zero sandbox.',
    defaultDeviceId: 'flipper-zero',
    moduleIds: ['protocol-subghz', 'protocol-infrared', 'protocol-ble', 'protocol-nfc'],
    usesVirtualOS: false,
    initialFaultIds: [],
  },
  {
    id: 'linux-net-triage',
    title: 'Flipper One Linux & Network Triage',
    description:
      'Spawns a dedicated isolated VirtualOSKernel (shell, POSIX VFS, services, DNS/firewall/topology) disconnected from your main session.',
    defaultDeviceId: 'flipper-one',
    moduleIds: ['gpio-logic'],
    usesVirtualOS: true,
    initialFaultIds: ['fault-net-ipv4-subnet-mismatch'],
  },
  {
    id: 'custom-blank',
    title: 'Custom Blank Experiment',
    description:
      'Clean-slate sandbox allowing you to pick any compatible virtual device, simulator modules, and optional isolated Virtual OS.',
    defaultDeviceId: 'flipper-zero',
    moduleIds: ['electronics-gpio'],
    usesVirtualOS: false,
    initialFaultIds: [],
  },
];

export const SandboxMetadataRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  fixtureId: z.string(),
  deviceId: z.string(),
  moduleIds: z.array(z.string()),
  usesVirtualOS: z.boolean(),
  seed: z.number().int(),
  createdAtMs: z.number().nonnegative(),
  status: z.enum(['running', 'stopped', 'disposed']),
});

export type SandboxMetadataRecord = z.infer<typeof SandboxMetadataRecordSchema>;

export interface CreateSandboxOptions {
  title?: string;
  fixtureId?: SandboxFixtureId;
  deviceId: DeviceId;
  moduleIds: string[];
  usesVirtualOS?: boolean;
  seed?: number;
  initialFaultIds?: string[];
  persistMetadata?: boolean;
}

export interface SandboxStateSnapshot {
  id: string;
  title: string;
  fixtureId: SandboxFixtureId;
  deviceId: DeviceId;
  moduleIds: string[];
  usesVirtualOS: boolean;
  seed: number;
  status: 'running' | 'stopped' | 'disposed';
  createdAtMs: number;
  sessions: Record<string, SimulationSessionSnapshot>;
  activeFaultIds: string[];
  snapshots: PlatformSnapshot[];
  actionTrace: RecordedAction[];
}

export class SandboxInstance {
  public readonly id: string;
  public readonly title: string;
  public readonly fixtureId: SandboxFixtureId;
  public readonly deviceId: DeviceId;
  public readonly moduleIds: string[];
  public readonly usesVirtualOS: boolean;
  public readonly seed: number;
  public readonly createdAtMs: number;

  private readonly engine: SimulationEngine;
  private readonly kernel: VirtualOSKernel;
  private readonly sessionsByModuleId = new Map<string, SimulationSession>();
  private readonly initialFaultIds: string[];
  private status: 'running' | 'stopped' | 'disposed' = 'running';
  private snapshots: PlatformSnapshot[] = [];
  private actionTrace: RecordedAction[] = [];
  private actionSeq = 0;
  private lastReport: InvestigationReport | null = null;
  private onUpdate: () => void;

  constructor(
    opts: {
      id: string;
      title: string;
      fixtureId: SandboxFixtureId;
      deviceId: DeviceId;
      moduleIds: string[];
      usesVirtualOS: boolean;
      seed: number;
      initialFaultIds: string[];
      engine: SimulationEngine;
    },
    onUpdate: () => void,
  ) {
    this.id = opts.id;
    this.title = opts.title;
    this.fixtureId = opts.fixtureId;
    this.deviceId = opts.deviceId;
    this.moduleIds = [...opts.moduleIds];
    this.usesVirtualOS = opts.usesVirtualOS;
    this.seed = opts.seed;
    this.initialFaultIds = [...opts.initialFaultIds];
    this.createdAtMs = Date.now();
    this.engine = opts.engine;
    this.kernel = new VirtualOSKernel();
    this.onUpdate = onUpdate;
  }

  public async initialize(): Promise<void> {
    await this.setupEnvironment();
  }

  private async setupEnvironment(): Promise<void> {
    await this.disposeSessions();
    this.kernel.resetAll();
    this.actionTrace = [];
    this.actionSeq = 0;

    for (let i = 0; i < this.moduleIds.length; i += 1) {
      const moduleId = this.moduleIds[i];
      const compat = this.engine.checkCompatibility(this.deviceId, moduleId);
      if (!compat.compatible) {
        throw new Error(compat.reason ?? `Module ${moduleId} incompatible with ${this.deviceId}.`);
      }
      const sessionId = `sbx-${this.id}-${moduleId}-${Date.now().toString(36)}-${i}`;
      const snap = await this.engine.createSession({
        deviceId: this.deviceId,
        moduleId,
        seed: this.seed + i,
        sessionId,
      });
      await this.engine.startSession(snap.sessionId);
      this.sessionsByModuleId.set(moduleId, this.engine.getSession(snap.sessionId));
    }

    // Apply fixture starter defaults if workbench included
    const wb = this.sessionsByModuleId.get('electronics-workbench');
    if (wb) {
      await wb.triggerAction('load-starter', { presetId: 'led-basic' });
    }

    for (const faultId of this.initialFaultIds) {
      const res = await sharedFaultInjector.injectFault(
        faultId,
        this.buildFaultContext(),
        this.engine,
      );
      if (res.ok) {
        this.recordAction('fault', faultId, 'inject');
      }
    }

    this.status = 'running';
    const initSnap = sharedSnapshotManager.captureSnapshot({
      label: `Initial Sandbox Baseline — ${this.title}`,
      kind: 'initial',
      scope: 'sandbox',
      scopeId: this.id,
      deviceId: this.deviceId,
      sessions: Array.from(this.sessionsByModuleId.values()),
      kernel: this.usesVirtualOS ? this.kernel : null,
      activeFaultIds: this.getActiveFaultIds(),
      actionTrace: [...this.actionTrace],
    });
    this.snapshots = [initSnap];
    this.syncDiagnostics('active');
    this.onUpdate();
  }

  private syncDiagnostics(cleanupState: 'active' | 'disposed'): void {
    sharedDiagnosticsService.upsertSandboxSummary({
      id: this.id,
      title: this.title,
      deviceId: this.deviceId,
      status: this.status,
      moduleIds: this.moduleIds,
      cleanupState,
    });
  }

  private recordAction(
    targetType: RecordedAction['targetType'],
    targetId: string,
    action: string,
    payload?: Record<string, unknown>,
  ): void {
    this.actionSeq += 1;
    this.actionTrace = [
      ...this.actionTrace,
      {
        sequence: this.actionSeq,
        timestampMs: Date.now(),
        targetType,
        targetId,
        action,
        payload,
      },
    ].slice(-400);
  }

  private buildFaultContext(): FaultExecutionContext {
    return {
      scopeId: this.id,
      sessionsByModuleId: this.sessionsByModuleId,
      kernel: this.kernel,
    };
  }

  public getKernel(): VirtualOSKernel {
    return this.kernel;
  }

  public getLastReport(): InvestigationReport | null {
    return this.lastReport;
  }

  public getActiveFaultIds(): string[] {
    if (this.status === 'disposed') return [];
    return sharedFaultInjector.detectActiveFaultIds(this.buildFaultContext());
  }

  public getState(): SandboxStateSnapshot {
    const sessions: Record<string, SimulationSessionSnapshot> = {};
    for (const [modId, session] of this.sessionsByModuleId.entries()) {
      sessions[modId] = session.getSnapshot();
    }
    return {
      id: this.id,
      title: this.title,
      fixtureId: this.fixtureId,
      deviceId: this.deviceId,
      moduleIds: [...this.moduleIds],
      usesVirtualOS: this.usesVirtualOS,
      seed: this.seed,
      status: this.status,
      createdAtMs: this.createdAtMs,
      sessions,
      activeFaultIds: this.getActiveFaultIds(),
      snapshots: [...this.snapshots],
      actionTrace: [...this.actionTrace],
    };
  }

  public async start(): Promise<void> {
    if (this.status === 'disposed') throw new Error('Sandbox has been disposed.');
    for (const s of this.sessionsByModuleId.values()) {
      const state = s.getSnapshot().lifecycleState;
      if (state === 'initialized' || state === 'stopped') {
        await this.engine.startSession(s.sessionId);
      } else if (state === 'paused') {
        await this.engine.resumeSession(s.sessionId);
      }
    }
    this.status = 'running';
    this.syncDiagnostics('active');
    this.engine.publish('sandbox:lifecycle', {
      sandboxId: this.id,
      action: 'started',
      deviceId: this.deviceId,
      moduleCount: this.moduleIds.length,
    });
    this.onUpdate();
  }

  public async stop(): Promise<void> {
    if (this.status === 'disposed') throw new Error('Sandbox has been disposed.');
    for (const s of this.sessionsByModuleId.values()) {
      const state = s.getSnapshot().lifecycleState;
      if (state === 'running' || state === 'paused') {
        await this.engine.stopSession(s.sessionId, 'sandbox-stopped');
      }
    }
    this.status = 'stopped';
    this.syncDiagnostics('active');
    this.engine.publish('sandbox:lifecycle', {
      sandboxId: this.id,
      action: 'stopped',
      deviceId: this.deviceId,
      moduleCount: this.moduleIds.length,
    });
    this.onUpdate();
  }

  public async resetModule(moduleId: string): Promise<void> {
    if (this.status === 'disposed') throw new Error('Sandbox has been disposed.');
    const session = this.sessionsByModuleId.get(moduleId);
    if (!session) throw new Error(`Module '${moduleId}' is not mounted in sandbox '${this.id}'.`);
    await this.engine.resetSession(session.sessionId);
    if (this.status === 'running') {
      await this.engine.startSession(session.sessionId);
    }
    sharedDiagnosticsService.recordEvent({
      scopeId: this.id,
      category: 'recovery-operation',
      severity: 'info',
      moduleId,
      sessionId: session.sessionId,
      description: `Reset individual module '${moduleId}' inside sandbox '${this.title}'`,
    });
    this.onUpdate();
  }

  public async resetAll(): Promise<void> {
    if (this.status === 'disposed') throw new Error('Sandbox has been disposed.');
    await this.setupEnvironment();
    this.engine.publish('sandbox:lifecycle', {
      sandboxId: this.id,
      action: 'reset',
      deviceId: this.deviceId,
      moduleCount: this.moduleIds.length,
    });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.id,
      category: 'recovery-operation',
      severity: 'info',
      description: `Performed full sandbox reset for '${this.title}'`,
    });
    this.onUpdate();
  }

  public async triggerModuleAction(
    moduleId: string,
    action: string,
    payload?: Record<string, unknown>,
  ): Promise<SimulationSessionSnapshot> {
    if (this.status !== 'running') {
      throw new Error('Start the sandbox before triggering simulation actions.');
    }
    const session = this.sessionsByModuleId.get(moduleId);
    if (!session) throw new Error(`Module '${moduleId}' is not in sandbox.`);
    const snap = await this.engine.triggerSessionAction(session.sessionId, action, payload);
    this.recordAction('module', moduleId, action, payload);
    sharedDiagnosticsService.recordEvent({
      scopeId: this.id,
      category: 'state-change',
      severity: 'info',
      moduleId,
      sessionId: session.sessionId,
      description: `Sandbox action '${action}' on ${moduleId}`,
      payloadSummary: payload,
    });
    this.onUpdate();
    return snap;
  }

  public executeShellCommand(rawCommand: string) {
    if (this.status !== 'running') {
      throw new Error('Start the sandbox before running terminal commands.');
    }
    const entry = this.kernel.executeShellCommand(rawCommand);
    this.recordAction('kernel-command', 'terminal', 'execute', { rawCommand });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.id,
      category: 'state-change',
      severity: entry.exitCode === 0 ? 'info' : 'warn',
      moduleId: 'virtual-os',
      description: `Sandbox shell: ${entry.command || rawCommand} (exit ${entry.exitCode})`,
    });
    this.onUpdate();
    return entry;
  }

  public controlKernelService(name: VirtualServiceName, action: 'start' | 'stop' | 'restart'): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.controlService(name, action);
    this.recordAction('kernel-service', name, action);
    this.onUpdate();
  }

  public chmodKernelFile(path: string, modeOctal: number, actor: 'user' | 'root' = 'root'): boolean {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    const res = this.kernel.fs.setEntryPermissions(path, modeOctal, actor);
    this.kernel.notifyFileChange(path, 'chmod');
    this.recordAction('kernel-fs', path, 'chmod', { modeOctal, actor });
    this.onUpdate();
    return res.ok;
  }

  public configureKernelNetwork(
    nodeId: string,
    ifaceName: string,
    cfg: { ipCidr?: string; gateway?: string; up?: boolean },
  ): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.network.configureInterface(nodeId, ifaceName, cfg);
    this.recordAction('kernel-network', `${nodeId}:${ifaceName}`, 'configure-interface', cfg);
    this.onUpdate();
  }

  public addKernelDnsRecord(
    nodeId: string,
    record: { hostname: string; type: 'A' | 'AAAA'; value: string; ttlSec?: number },
  ): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.network.addDnsRecord(nodeId, {
      hostname: record.hostname,
      type: record.type,
      value: record.value,
      ttlSec: record.ttlSec ?? 300,
    });
    this.recordAction('kernel-network', nodeId, 'add-dns-record', record);
    this.onUpdate();
  }

  public removeKernelFirewallRule(nodeId: string, ruleId: string): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.network.removeFirewallRule(nodeId, ruleId);
    this.recordAction('kernel-network', nodeId, 'remove-firewall-rule', { ruleId });
    this.onUpdate();
  }

  public toggleKernelFirewallRule(nodeId: string, ruleId: string): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.network.toggleFirewallRule(nodeId, ruleId);
    this.recordAction('kernel-network', nodeId, 'toggle-firewall-rule', { ruleId });
    this.onUpdate();
  }

  public addKernelRoute(
    nodeId: string,
    route: { destinationCidr: string; nextHop: string; interfaceName: string; metric?: number },
  ): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.network.addRoute(nodeId, {
      destinationCidr: route.destinationCidr,
      nextHop: route.nextHop,
      interfaceName: route.interfaceName,
      metric: route.metric ?? 100,
    });
    this.recordAction('kernel-network', nodeId, 'add-route', route);
    this.onUpdate();
  }

  public loadKernelTopology(topologyId: SampleTopologyId): void {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    this.kernel.loadTopology(topologyId);
    this.recordAction('kernel-network', 'topology', 'load-topology', { topologyId });
    this.onUpdate();
  }

  public runKernelPing(sourceNodeId: string, target: string, count = 3) {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    const res = this.kernel.network.ping(sourceNodeId, target, count);
    this.recordAction('kernel-network', sourceNodeId, 'ping', { target, count });
    this.onUpdate();
    return res;
  }

  public async injectFault(faultId: string): Promise<{ ok: boolean; summary: string }> {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    const res = await sharedFaultInjector.injectFault(
      faultId,
      this.buildFaultContext(),
      this.engine,
    );
    if (res.ok) {
      this.recordAction('fault', faultId, 'inject');
      sharedDiagnosticsService.recordEvent({
        scopeId: this.id,
        category: 'fault-injected',
        severity: 'warn',
        description: res.summary,
        payloadSummary: { faultId },
      });
      this.onUpdate();
    }
    return res;
  }

  public async clearFault(faultId: string): Promise<{ ok: boolean; summary: string }> {
    if (this.status !== 'running') throw new Error('Sandbox must be running.');
    const res = await sharedFaultInjector.clearFault(
      faultId,
      this.buildFaultContext(),
      this.engine,
    );
    if (res.ok) {
      this.recordAction('fault', faultId, 'clear');
      sharedDiagnosticsService.recordEvent({
        scopeId: this.id,
        category: 'fault-cleared',
        severity: 'info',
        description: res.summary,
        payloadSummary: { faultId },
      });
      this.onUpdate();
    }
    return res;
  }

  public async captureSnapshot(
    label: string,
    kind: PlatformSnapshot['kind'] = 'checkpoint',
    persistToDb = true,
  ): Promise<PlatformSnapshot> {
    const snap = sharedSnapshotManager.captureSnapshot({
      label,
      kind,
      scope: 'sandbox',
      scopeId: this.id,
      deviceId: this.deviceId,
      sessions: Array.from(this.sessionsByModuleId.values()),
      kernel: this.usesVirtualOS ? this.kernel : null,
      activeFaultIds: this.getActiveFaultIds(),
      actionTrace: [...this.actionTrace],
    });
    this.snapshots = [snap, ...this.snapshots].slice(0, 30);
    if (persistToDb) {
      await sharedSnapshotManager.persistSnapshot(snap);
    }
    this.engine.publish('snapshot:saved', {
      snapshotId: snap.id,
      scope: 'sandbox',
      scopeId: this.id,
      kind: snap.kind,
      label: snap.label,
    });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.id,
      category: 'snapshot-created',
      severity: 'info',
      description: `Sandbox snapshot "${snap.label}" captured`,
      payloadSummary: { snapshotId: snap.id, label: snap.label },
    });
    this.onUpdate();
    return snap;
  }

  private async executeRecordedAction(action: RecordedAction): Promise<void> {
    const payload = action.payload ?? {};
    if (action.targetType === 'module') {
      const s = this.sessionsByModuleId.get(action.targetId);
      if (s) {
        await this.engine.triggerSessionAction(s.sessionId, action.action, payload);
      }
      return;
    }
    if (action.targetType === 'fault') {
      if (action.action === 'inject') {
        await sharedFaultInjector.injectFault(action.targetId, this.buildFaultContext(), this.engine);
      } else if (action.action === 'clear') {
        await sharedFaultInjector.clearFault(action.targetId, this.buildFaultContext(), this.engine);
      }
      return;
    }
    if (action.targetType === 'kernel-command' && typeof payload.rawCommand === 'string') {
      this.kernel.executeShellCommand(payload.rawCommand);
      return;
    }
    if (
      action.targetType === 'kernel-service' &&
      (action.action === 'start' || action.action === 'stop' || action.action === 'restart')
    ) {
      this.kernel.controlService(action.targetId as VirtualServiceName, action.action);
      return;
    }
    if (action.targetType === 'kernel-fs' && action.action === 'chmod' && typeof payload.modeOctal === 'number') {
      this.kernel.fs.setEntryPermissions(
        action.targetId,
        payload.modeOctal,
        (payload.actor as 'user' | 'root') ?? 'root',
      );
      return;
    }
    if (action.targetType === 'kernel-network') {
      if (action.action === 'configure-interface') {
        const [nodeId, iface] = action.targetId.split(':');
        if (nodeId && iface) {
          this.kernel.network.configureInterface(nodeId, iface, payload as {
            ipCidr?: string;
            gateway?: string;
            up?: boolean;
          });
        }
      } else if (action.action === 'add-dns-record') {
        this.kernel.network.addDnsRecord(action.targetId, {
          hostname: String(payload.hostname ?? ''),
          type: (payload.type as 'A' | 'AAAA') ?? 'A',
          value: String(payload.value ?? ''),
          ttlSec: Number(payload.ttlSec ?? 300),
        });
      } else if (action.action === 'remove-firewall-rule' && typeof payload.ruleId === 'string') {
        this.kernel.network.removeFirewallRule(action.targetId, payload.ruleId);
      } else if (action.action === 'toggle-firewall-rule' && typeof payload.ruleId === 'string') {
        this.kernel.network.toggleFirewallRule(action.targetId, payload.ruleId);
      } else if (action.action === 'add-route') {
        this.kernel.network.addRoute(action.targetId, {
          destinationCidr: String(payload.destinationCidr ?? ''),
          nextHop: String(payload.nextHop ?? ''),
          interfaceName: String(payload.interfaceName ?? 'eth0'),
          metric: Number(payload.metric ?? 100),
        });
      } else if (action.action === 'load-topology' && typeof payload.topologyId === 'string') {
        this.kernel.loadTopology(payload.topologyId as SampleTopologyId);
      } else if (action.action === 'ping' && typeof payload.target === 'string') {
        this.kernel.network.ping(action.targetId, payload.target, Number(payload.count ?? 3));
      }
    }
  }

  public async restoreSnapshot(snapshot: PlatformSnapshot) {
    const res = await sharedSnapshotManager.restoreSnapshot(snapshot, {
      sessionsByModuleId: this.sessionsByModuleId,
      kernel: this.usesVirtualOS ? this.kernel : null,
      replayExecutor: (act) => this.executeRecordedAction(act),
      engine: this.engine,
    });
    if (res.ok) {
      this.actionTrace = [...snapshot.actionTrace];
      this.actionSeq = snapshot.actionTrace.length;
      sharedDiagnosticsService.recordEvent({
        scopeId: this.id,
        category: 'snapshot-restored',
        severity: 'info',
        description: `Restored sandbox snapshot "${snapshot.label}"`,
        payloadSummary: { snapshotId: snapshot.id, label: snapshot.label },
      });
      this.onUpdate();
    }
    return res;
  }

  public async replayActionTrace(
    actions: RecordedAction[],
    onStep?: (index: number, action: RecordedAction) => void,
    stepDelayMs = 0,
  ): Promise<number> {
    for (const s of this.sessionsByModuleId.values()) {
      await s.reset();
      await s.start();
    }
    if (this.usesVirtualOS) {
      this.kernel.resetAll();
    }
    const wb = this.sessionsByModuleId.get('electronics-workbench');
    if (wb) {
      await wb.triggerAction('load-starter', { presetId: 'led-basic' });
    }
    const count = await sharedSnapshotManager.replayActionTrace(
      actions,
      (act) => this.executeRecordedAction(act),
      onStep,
      stepDelayMs,
    );
    this.onUpdate();
    return count;
  }

  public diffAgainstInitial(target?: PlatformSnapshot): SnapshotDiffItem[] {
    const initial =
      this.snapshots.find((s) => s.kind === 'initial') ??
      this.snapshots[this.snapshots.length - 1];
    if (!initial) return [];

    const current =
      target ??
      sharedSnapshotManager.captureSnapshot({
        label: 'Live Sandbox State',
        kind: 'current',
        scope: 'sandbox',
        scopeId: this.id,
        deviceId: this.deviceId,
        sessions: Array.from(this.sessionsByModuleId.values()),
        kernel: this.usesVirtualOS ? this.kernel : null,
        activeFaultIds: this.getActiveFaultIds(),
        actionTrace: [...this.actionTrace],
      });
    return sharedSnapshotManager.diffSnapshots(initial, current);
  }

  public async generateReport(persistToDb = true): Promise<InvestigationReport> {
    const diffs = this.diffAgainstInitial();
    const timelineEvents = sharedDiagnosticsService.listTimelineEvents({ scopeId: this.id });
    const report = sharedReportGenerator.generate({
      scopeType: 'sandbox',
      scopeId: this.id,
      title: `Sandbox Experiment — ${this.title}`,
      deviceId: this.deviceId,
      overview: `Isolated simulation sandbox (${this.fixtureId}) running ${this.moduleIds.length} module session(s)${this.usesVirtualOS ? ' + isolated VirtualOSKernel' : ''}.`,
      initialConditions: [
        `Fixture preset: ${this.fixtureId}`,
        `Target device: ${this.deviceId} (seed=${this.seed})`,
        `Mounted modules: ${this.moduleIds.join(', ') || 'none'}`,
      ],
      tasksAttempted: this.moduleIds.map((m) => ({
        id: m,
        title: `Sandbox Module: ${m}`,
        status: this.sessionsByModuleId.get(m)?.getSnapshot().lifecycleState === 'running'
          ? ('completed' as const)
          : ('pending' as const),
      })),
      discoveredIssues: this.getActiveFaultIds().map((f) => `Active fault: ${f}`),
      correctiveActions: this.actionTrace.slice(-20).map(
        (a) => `[#${a.sequence}] ${a.targetType}:${a.targetId} -> ${a.action}`,
      ),
      finalOutcome: `Sandbox status=${this.status}; ${this.getActiveFaultIds().length} active fault(s); ${this.snapshots.length} snapshot(s) captured.`,
      timelineEvents,
      diffs,
    });
    this.lastReport = report;
    if (persistToDb) {
      await sharedReportGenerator.persistReport(report);
    }
    this.onUpdate();
    return report;
  }

  private async disposeSessions(): Promise<void> {
    for (const s of this.sessionsByModuleId.values()) {
      try {
        await this.engine.disposeSession(s.sessionId);
      } catch {
        // Ignore externally disposed session
      }
    }
    this.sessionsByModuleId.clear();
  }

  public async dispose(): Promise<void> {
    if (this.status === 'disposed') return;
    this.status = 'disposed';
    await this.disposeSessions();
    this.syncDiagnostics('disposed');
    this.engine.publish('sandbox:lifecycle', {
      sandboxId: this.id,
      action: 'disposed',
      deviceId: this.deviceId,
      moduleCount: this.moduleIds.length,
    });
    this.onUpdate();
  }
}

export class SandboxManager {
  private readonly engineOverride?: SimulationEngine;
  private sandboxes = new Map<string, SandboxInstance>();
  private activeSandboxId: string | null = null;
  private listeners = new Set<() => void>();
  private seq = 0;

  constructor(options?: { engine?: SimulationEngine }) {
    this.engineOverride = options?.engine;
  }

  private getEngine(): SimulationEngine {
    return this.engineOverride ?? getSharedSimulationEngine();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  public async createSandbox(options: CreateSandboxOptions): Promise<SandboxInstance> {
    const engine = this.getEngine();
    const fixtureId: SandboxFixtureId = options.fixtureId ?? 'custom-blank';
    const preset = SANDBOX_FIXTURE_PRESETS.find((p) => p.id === fixtureId);

    const uniqueModules = Array.from(new Set(options.moduleIds));
    for (const modId of uniqueModules) {
      const compat = engine.checkCompatibility(options.deviceId, modId);
      if (!compat.compatible) {
        throw new Error(compat.reason ?? `Module '${modId}' is incompatible with '${options.deviceId}'.`);
      }
    }

    this.seq += 1;
    const id = `sbx-${Date.now().toString(36)}-${this.seq}`;
    const title = options.title?.trim() || preset?.title || `Sandbox #${this.seq}`;
    const instance = new SandboxInstance(
      {
        id,
        title,
        fixtureId,
        deviceId: options.deviceId,
        moduleIds: uniqueModules,
        usesVirtualOS: options.usesVirtualOS ?? preset?.usesVirtualOS ?? false,
        seed: options.seed ?? 4200 + this.seq,
        initialFaultIds: options.initialFaultIds ?? preset?.initialFaultIds ?? [],
        engine,
      },
      () => this.notify(),
    );

    await instance.initialize();
    this.sandboxes.set(id, instance);
    this.activeSandboxId = id;

    engine.publish('sandbox:lifecycle', {
      sandboxId: id,
      action: 'created',
      deviceId: options.deviceId,
      moduleCount: uniqueModules.length,
    });
    sharedDiagnosticsService.recordEvent({
      scopeId: id,
      category: 'sandbox-lifecycle',
      severity: 'info',
      description: `Created isolated sandbox "${title}" (${options.deviceId}, ${uniqueModules.length} modules)`,
      payloadSummary: { sandboxId: id, fixtureId, modules: uniqueModules },
    });

    if (options.persistMetadata !== false) {
      await putArtifactRecord(
        STORE_NAMES.sandboxRecords,
        SandboxMetadataRecordSchema,
        {
          id,
          title,
          fixtureId,
          deviceId: options.deviceId,
          moduleIds: uniqueModules,
          usesVirtualOS: instance.usesVirtualOS,
          seed: instance.seed,
          createdAtMs: instance.createdAtMs,
          status: 'running',
        },
        30,
      );
    }

    this.notify();
    return instance;
  }

  public getSandbox(id: string): SandboxInstance | undefined {
    return this.sandboxes.get(id);
  }

  public getActiveSandbox(): SandboxInstance | undefined {
    return this.activeSandboxId ? this.sandboxes.get(this.activeSandboxId) : undefined;
  }

  public setActiveSandboxId(id: string | null): void {
    this.activeSandboxId = id;
    this.notify();
  }

  public listSandboxes(): SandboxInstance[] {
    return Array.from(this.sandboxes.values());
  }

  public async listPersistedSandboxRecords(): Promise<SandboxMetadataRecord[]> {
    const items = await listArtifactRecords(
      STORE_NAMES.sandboxRecords,
      SandboxMetadataRecordSchema,
    );
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }

  public async disposeSandbox(id: string): Promise<void> {
    const instance = this.sandboxes.get(id);
    if (!instance) return;
    await instance.dispose();
    this.sandboxes.delete(id);
    if (this.activeSandboxId === id) {
      const remaining = Array.from(this.sandboxes.keys());
      this.activeSandboxId = remaining[0] ?? null;
    }
    this.notify();
  }

  public async disposeAll(): Promise<void> {
    for (const id of Array.from(this.sandboxes.keys())) {
      await this.disposeSandbox(id);
    }
  }
}

export const sharedSandboxManager = new SandboxManager();
