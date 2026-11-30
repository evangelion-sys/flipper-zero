import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import type { SimulationEngine } from '@/core/simulation/core/SimulationEngine';
import type { VirtualOSKernel, VirtualOSKernelSnapshot } from '@/core/virtual-os/core/VirtualOSKernel';
import {
  PlatformSnapshotSchema,
  PLATFORM_SNAPSHOT_SCHEMA_VERSION,
  type PlatformSnapshot,
  type RecordedAction,
  type SessionSnapshotSummary,
  type SnapshotDiffItem,
  type SnapshotKind,
  type SnapshotScope,
} from '@/core/snapshots/SnapshotSchema';
import { sanitizeDiagnosticsPayload } from '@/core/storage/localPersistence';
import {
  deleteArtifactRecord,
  listArtifactRecords,
  putArtifactRecord,
  STORE_NAMES,
} from '@/core/storage/indexedDbStore';
import type { DeviceId } from '@/types/device';

export interface CaptureSnapshotOptions {
  id?: string;
  label: string;
  kind: SnapshotKind;
  scope: SnapshotScope;
  scopeId: string;
  deviceId: DeviceId;
  sessions: SimulationSession[];
  kernel?: VirtualOSKernel | null;
  activeFaultIds: string[];
  actionTrace: RecordedAction[];
  scenarioMeta?: {
    status: string;
    completedTaskIds: string[];
    failedTaskIds: string[];
  };
}

function summarizeSession(session: SimulationSession): SessionSnapshotSummary {
  const snap = session.getSnapshot();
  const gpioPins: SessionSnapshotSummary['gpioPins'] = {};
  for (const [pinId, pin] of Object.entries(snap.peripherals.gpio.pins)) {
    gpioPins[pinId] = { id: pin.id, mode: pin.mode, level: pin.level };
  }

  return {
    sessionId: snap.sessionId,
    moduleId: snap.moduleId,
    moduleName: snap.moduleName,
    deviceId: snap.deviceId,
    lifecycleState: snap.lifecycleState,
    mode: snap.mode,
    seed: snap.seed,
    virtualTimeMs: snap.virtualTimeMs,
    tickCount: snap.tickCount,
    moduleState: sanitizeDiagnosticsPayload(snap.moduleState),
    displayTitle: snap.peripherals.display.screenTitle,
    displayLines: [...snap.peripherals.display.lines],
    gpioPins,
  };
}

export class SnapshotManager {
  public captureSnapshot(opts: CaptureSnapshotOptions): PlatformSnapshot {
    const now = Date.now();
    const id =
      opts.id ??
      `snap-${opts.scope}-${opts.kind}-${now.toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;

    const kernelSnap = opts.kernel ? opts.kernel.exportKernelSnapshot() : undefined;

    const raw: PlatformSnapshot = {
      schemaVersion: PLATFORM_SNAPSHOT_SCHEMA_VERSION,
      id,
      label: opts.label.trim().slice(0, 120) || 'Captured Snapshot',
      kind: opts.kind,
      scope: opts.scope,
      scopeId: opts.scopeId,
      deviceId: opts.deviceId,
      createdAtMs: now,
      sessions: opts.sessions.map(summarizeSession),
      kernel: kernelSnap as PlatformSnapshot['kernel'],
      activeFaultIds: [...opts.activeFaultIds],
      actionTrace: opts.actionTrace.slice(-400).map((a) => ({
        ...a,
        payload: a.payload ? sanitizeDiagnosticsPayload(a.payload) : undefined,
      })),
      scenarioMeta: opts.scenarioMeta
        ? {
            status: opts.scenarioMeta.status,
            completedTaskIds: [...opts.scenarioMeta.completedTaskIds],
            failedTaskIds: [...opts.scenarioMeta.failedTaskIds],
          }
        : undefined,
    };

    return PlatformSnapshotSchema.parse(raw);
  }

  public validateImportJson(rawJson: string):
    | { ok: true; snapshot: PlatformSnapshot }
    | { ok: false; error: string } {
    if (!rawJson || !rawJson.trim()) {
      return { ok: false, error: 'Snapshot JSON payload is empty.' };
    }
    if (rawJson.length > 2_000_000) {
      return { ok: false, error: 'Snapshot payload exceeds the 2 MB browser safety limit.' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: 'Corrupted snapshot: invalid JSON syntax.' };
    }

    const version = (parsed as { schemaVersion?: unknown })?.schemaVersion;
    if (version !== PLATFORM_SNAPSHOT_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Incompatible snapshot schemaVersion (${String(version ?? 'missing')}). Expected v${PLATFORM_SNAPSHOT_SCHEMA_VERSION}.`,
      };
    }

    const validated = PlatformSnapshotSchema.safeParse(parsed);
    if (!validated.success) {
      const issue = validated.error.issues[0];
      return {
        ok: false,
        error: `Corrupted snapshot at '${issue?.path.join('.') || 'root'}': ${issue?.message ?? 'Validation error'}.`,
      };
    }

    return { ok: true, snapshot: validated.data };
  }

  public async persistSnapshot(snapshot: PlatformSnapshot): Promise<{ ok: boolean; backend: string }> {
    const res = await putArtifactRecord(STORE_NAMES.snapshots, PlatformSnapshotSchema, snapshot, 60);
    return { ok: res.ok, backend: res.backend };
  }

  public async listPersistedSnapshots(): Promise<PlatformSnapshot[]> {
    const all = await listArtifactRecords(STORE_NAMES.snapshots, PlatformSnapshotSchema);
    return all.sort((a, b) => b.createdAtMs - a.createdAtMs);
  }

  public async deletePersistedSnapshot(id: string): Promise<void> {
    await deleteArtifactRecord(STORE_NAMES.snapshots, id);
  }

  /**
   * Restores VirtualOS kernel snapshot and replays deterministic module actions
   * from a clean session baseline so peripherals and module internals match cleanly.
   */
  public async restoreSnapshot(
    snapshot: PlatformSnapshot,
    targets: {
      sessionsByModuleId: Map<string, SimulationSession>;
      kernel?: VirtualOSKernel | null;
      replayExecutor: (action: RecordedAction) => Promise<void> | void;
      engine?: SimulationEngine;
    },
  ): Promise<{ ok: boolean; replayedActions: number; error?: string }> {
    try {
      // 1. Reset every session in scope back to clean baseline (no faults, clean peripherals)
      for (const session of targets.sessionsByModuleId.values()) {
        await session.reset();
        const saved = snapshot.sessions.find((s) => s.moduleId === session.moduleId);
        if (saved?.lifecycleState === 'running') {
          await session.start();
        }
      }

      // 2. If kernel snapshot exists, restore clean kernel first before replaying non-kernel or post-kernel steps
      if (snapshot.kernel && targets.kernel) {
        targets.kernel.importKernelSnapshot(snapshot.kernel as unknown as VirtualOSKernelSnapshot);
      }

      // 3. Replay recorded module / fault actions deterministically when snapshot captured an action trace
      //    Skip kernel-network/kernel-service/kernel-fs actions if kernel snapshot was already directly restored above,
      //    so kernel state matches snapshot.kernel 1:1 without double-applying commands.
      let replayed = 0;
      for (const action of snapshot.actionTrace) {
        if (
          snapshot.kernel &&
          (action.targetType === 'kernel-command' ||
            action.targetType === 'kernel-service' ||
            action.targetType === 'kernel-fs' ||
            action.targetType === 'kernel-network')
        ) {
          continue;
        }
        await targets.replayExecutor(action);
        replayed += 1;
      }

      if (targets.engine) {
        targets.engine.publish('snapshot:restored', {
          snapshotId: snapshot.id,
          scope: snapshot.scope,
          scopeId: snapshot.scopeId,
          label: snapshot.label,
        });
      }

      return { ok: true, replayedActions: replayed };
    } catch (err) {
      return {
        ok: false,
        replayedActions: 0,
        error: err instanceof Error ? err.message : 'Failed to restore snapshot.',
      };
    }
  }

  public async replayActionTrace(
    actions: RecordedAction[],
    executor: (action: RecordedAction) => Promise<void> | void,
    onStep?: (index: number, action: RecordedAction) => void,
    stepDelayMs = 0,
  ): Promise<number> {
    let executed = 0;
    for (let i = 0; i < actions.length; i += 1) {
      const act = actions[i];
      await executor(act);
      executed += 1;
      onStep?.(i, act);
      if (stepDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, stepDelayMs));
      }
    }
    return executed;
  }

  public diffSnapshots(before: PlatformSnapshot, after: PlatformSnapshot): SnapshotDiffItem[] {
    const diffs: SnapshotDiffItem[] = [];

    // 1. Fault diffs
    const beforeFaults = new Set(before.activeFaultIds);
    const afterFaults = new Set(after.activeFaultIds);
    for (const f of after.activeFaultIds) {
      if (!beforeFaults.has(f)) {
        diffs.push({
          area: 'fault',
          target: f,
          field: 'status',
          before: 'inactive',
          after: 'injected',
        });
      }
    }
    for (const f of before.activeFaultIds) {
      if (!afterFaults.has(f)) {
        diffs.push({
          area: 'fault',
          target: f,
          field: 'status',
          before: 'injected',
          after: 'cleared',
        });
      }
    }

    // 2. Module state diffs (scalar / summary fields)
    for (const afterSess of after.sessions) {
      const beforeSess = before.sessions.find((s) => s.moduleId === afterSess.moduleId);
      if (!beforeSess) {
        diffs.push({
          area: 'module',
          target: afterSess.moduleId,
          field: 'presence',
          before: 'absent',
          after: afterSess.lifecycleState,
        });
        continue;
      }

      const keys = new Set([
        ...Object.keys(beforeSess.moduleState),
        ...Object.keys(afterSess.moduleState),
      ]);
      for (const k of keys) {
        const bv = beforeSess.moduleState[k];
        const av = afterSess.moduleState[k];
        if (k === 'waveform' || k === 'compareWaveform' || k === 'spectrum' || k === 'txWaveform' || k === 'rxWaveform') {
          continue; // skip huge waveform arrays in human diff
        }
        const bs = JSON.stringify(bv);
        const as = JSON.stringify(av);
        if (bs !== as) {
          diffs.push({
            area: 'module',
            target: afterSess.moduleId,
            field: k,
            before: bs?.slice(0, 120) ?? 'undefined',
            after: as?.slice(0, 120) ?? 'undefined',
          });
        }
      }

      // GPIO pin diffs
      for (const [pinId, afterPin] of Object.entries(afterSess.gpioPins)) {
        const beforePin = beforeSess.gpioPins[pinId];
        if (!beforePin) continue;
        if (beforePin.mode !== afterPin.mode || beforePin.level !== afterPin.level) {
          diffs.push({
            area: 'gpio',
            target: `${afterSess.moduleId}:${pinId}`,
            field: 'mode/level',
            before: `${beforePin.mode}:${beforePin.level}`,
            after: `${afterPin.mode}:${afterPin.level}`,
          });
        }
      }
    }

    // 3. Kernel diffs
    if (before.kernel && after.kernel) {
      for (const afterSvc of after.kernel.services) {
        const beforeSvc = before.kernel.services.find((s) => s.name === afterSvc.name);
        if (beforeSvc && beforeSvc.status !== afterSvc.status) {
          diffs.push({
            area: 'os-service',
            target: afterSvc.name,
            field: 'status',
            before: beforeSvc.status,
            after: afterSvc.status,
          });
        }
      }

      const beforeFiles = new Map(before.kernel.fsEntries.map((f) => [f.path, f]));
      for (const af of after.kernel.fsEntries) {
        const bf = beforeFiles.get(af.path);
        if (!bf) {
          diffs.push({
            area: 'os-file',
            target: af.path,
            field: 'created',
            before: 'missing',
            after: `mode=${af.mode.toString(8)} owner=${af.owner}`,
          });
        } else if (bf.mode !== af.mode || bf.owner !== af.owner || bf.content !== af.content) {
          diffs.push({
            area: 'os-file',
            target: af.path,
            field: bf.mode !== af.mode || bf.owner !== af.owner ? 'mode/owner' : 'content',
            before: `mode=${bf.mode.toString(8)} owner=${bf.owner}`,
            after: `mode=${af.mode.toString(8)} owner=${af.owner}`,
          });
        }
      }

      // Network IP, route, firewall, DNS, faultConfig diffs
      for (const an of after.kernel.network.nodes) {
        const bn = before.kernel.network.nodes.find((n) => n.id === an.id);
        if (!bn) continue;
        for (const ai of an.interfaces) {
          const bi = bn.interfaces.find((i) => i.name === ai.name);
          if (
            bi &&
            (bi.ipAddress !== ai.ipAddress ||
              bi.prefixLength !== ai.prefixLength ||
              bi.gateway !== ai.gateway ||
              bi.up !== ai.up)
          ) {
            diffs.push({
              area: 'network',
              target: `${an.id}:${ai.name}`,
              field: 'ipv4/state',
              before: `${bi.ipAddress}/${bi.prefixLength} gw=${bi.gateway || 'none'} up=${bi.up}`,
              after: `${ai.ipAddress}/${ai.prefixLength} gw=${ai.gateway || 'none'} up=${ai.up}`,
            });
          }
        }
        if (JSON.stringify(bn.routes) !== JSON.stringify(an.routes)) {
          diffs.push({
            area: 'network',
            target: an.id,
            field: 'routes',
            before: `${bn.routes.length} route(s)`,
            after: `${an.routes.length} route(s)`,
          });
        }
        if (JSON.stringify(bn.firewallRules) !== JSON.stringify(an.firewallRules)) {
          diffs.push({
            area: 'network',
            target: an.id,
            field: 'firewallRules',
            before: `${bn.firewallRules.filter((r) => r.enabled).length} enabled`,
            after: `${an.firewallRules.filter((r) => r.enabled).length} enabled`,
          });
        }
        if (JSON.stringify(bn.dnsRecords) !== JSON.stringify(an.dnsRecords)) {
          diffs.push({
            area: 'network',
            target: an.id,
            field: 'dnsRecords',
            before: `${bn.dnsRecords?.length ?? 0} records`,
            after: `${an.dnsRecords?.length ?? 0} records`,
          });
        }
      }

      const bfCfg = before.kernel.network.faultConfig;
      const afCfg = after.kernel.network.faultConfig;
      if (JSON.stringify(bfCfg) !== JSON.stringify(afCfg)) {
        diffs.push({
          area: 'network',
          target: 'transport',
          field: 'faultConfig',
          before: `loss=${bfCfg?.packetLossPercent ?? 0}% delay=${bfCfg?.addedLatencyMs ?? 0}ms`,
          after: `loss=${afCfg?.packetLossPercent ?? 0}% delay=${afCfg?.addedLatencyMs ?? 0}ms`,
        });
      }
    }

    // 4. Scenario progress diff
    if (before.scenarioMeta && after.scenarioMeta) {
      if (
        before.scenarioMeta.status !== after.scenarioMeta.status ||
        before.scenarioMeta.completedTaskIds.length !== after.scenarioMeta.completedTaskIds.length
      ) {
        diffs.push({
          area: 'scenario',
          target: after.scopeId,
          field: 'progress',
          before: `${before.scenarioMeta.status} (${before.scenarioMeta.completedTaskIds.length} tasks)`,
          after: `${after.scenarioMeta.status} (${after.scenarioMeta.completedTaskIds.length} tasks)`,
        });
      }
    }

    return diffs;
  }
}

export const sharedSnapshotManager = new SnapshotManager();
