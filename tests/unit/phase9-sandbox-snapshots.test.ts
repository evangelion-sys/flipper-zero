import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SandboxManager } from '@/core/sandbox/SandboxManager';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import { resetSharedSimulationEngine, getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { getSharedVirtualOSKernel, resetSharedVirtualOSKernelForTests } from '@/stores/useVirtualOSStore';

beforeEach(async () => {
  await resetSharedSimulationEngine();
  resetSharedVirtualOSKernelForTests();
});

afterEach(async () => {
  await resetSharedSimulationEngine();
  resetSharedVirtualOSKernelForTests();
});

describe('Phase 9 Isolated Sandbox & Snapshot Manager', () => {
  it('enforces capability compatibility, isolates sandbox state from main VirtualOS store, and supports per-module & full reset', async () => {
    const engine = getSharedSimulationEngine();
    const manager = new SandboxManager({ engine });

    // Reject incompatible Sub-GHz module on Flipper One
    await expect(
      manager.createSandbox({
        title: 'Invalid SubGHz on One',
        deviceId: 'flipper-one',
        moduleIds: ['protocol-subghz'],
        persistMetadata: false,
      }),
    ).rejects.toThrow();

    // Create isolated Flipper Zero sandbox + isolated Virtual OS
    const sbx = await manager.createSandbox({
      title: 'Isolated Dual-Module Bench',
      deviceId: 'flipper-zero',
      moduleIds: ['electronics-gpio', 'electronics-uart'],
      usesVirtualOS: true,
      seed: 7777,
      persistMetadata: false,
    });

    // Mutate sandbox GPIO + UART + isolated Virtual OS hostname
    await sbx.triggerModuleAction('electronics-gpio', 'write-level', {
      pinId: 'PA7',
      level: 'HIGH',
    });
    await sbx.triggerModuleAction('electronics-uart', 'configure', { rxBaudRate: 9600 });
    sbx.controlKernelService('syslog', 'stop');

    // Verify normal VirtualOSStore remains completely unaffected (syslog still active!)
    expect(getSharedVirtualOSKernel().services.isServiceActive('syslog')).toBe(true);
    expect(sbx.getKernel().services.isServiceActive('syslog')).toBe(false);

    // Individual module reset resets ONLY UART without resetting GPIO PA7!
    await sbx.resetModule('electronics-uart');
    const afterPartial = sbx.getState();
    expect(
      (afterPartial.sessions['electronics-uart'].moduleState.rxConfig as { baudRate: number })
        .baudRate,
    ).toBe(115200);
    expect(afterPartial.sessions['electronics-gpio'].peripherals.gpio.pins.PA7.level).toBe('HIGH');

    // Full reset restores everything cleanly including isolated OS services
    await sbx.resetAll();
    expect(sbx.getKernel().services.isServiceActive('syslog')).toBe(true);

    // Disposal removes sandbox sessions cleanly
    await manager.disposeSandbox(sbx.id);
    expect(engine.listSessions().length).toBe(0);
  });

  it('captures, diffs, restores, deterministically replays action traces, and rejects corrupted or wrong-version JSON', async () => {
    const engine = getSharedSimulationEngine();
    const manager = new SandboxManager({ engine });

    const sbx = await manager.createSandbox({
      title: 'Snapshot Replay Test',
      deviceId: 'flipper-zero',
      moduleIds: ['electronics-gpio', 'electronics-spi'],
      usesVirtualOS: true,
      seed: 5511,
      persistMetadata: false,
    });

    const initialSnap = sbx.getState().snapshots[0];
    expect(initialSnap.kind).toBe('initial');

    // Perform actions & capture checkpoint
    await sbx.triggerModuleAction('electronics-gpio', 'set-mode', {
      pinId: 'PA7',
      mode: 'output',
    });
    await sbx.triggerModuleAction('electronics-gpio', 'write-level', {
      pinId: 'PA7',
      level: 'HIGH',
    });
    await sbx.triggerModuleAction('electronics-spi', 'configure', { mode: 3 });
    const checkpoint = await sbx.captureSnapshot('SPI Mode 3 + PA7 High', 'checkpoint', false);

    // Verify diff detects real changes
    const diffs = sharedSnapshotManager.diffSnapshots(initialSnap, checkpoint);
    expect(diffs.some((d) => d.area === 'gpio' && d.target.includes('PA7'))).toBe(true);
    expect(diffs.some((d) => d.area === 'module' && d.field === 'mode')).toBe(true);

    // Restore back to initial snapshot -> PA7 LOW, SPI Mode 0
    const restoreInitial = await sbx.restoreSnapshot(initialSnap);
    expect(restoreInitial.ok).toBe(true);
    expect(sbx.getState().sessions['electronics-spi'].moduleState.mode).toBe(0);

    // Deterministic step-by-step replay of checkpoint action trace reconstructs SPI Mode 3 + PA7 HIGH
    const steps: number[] = [];
    const replayedCount = await sbx.replayActionTrace(checkpoint.actionTrace, (idx) => {
      steps.push(idx);
    });
    expect(replayedCount).toBe(checkpoint.actionTrace.length);
    expect(steps.length).toBe(checkpoint.actionTrace.length);
    expect(sbx.getState().sessions['electronics-spi'].moduleState.mode).toBe(3);
    expect(sbx.getState().sessions['electronics-gpio'].peripherals.gpio.pins.PA7.level).toBe(
      'HIGH',
    );

    // Corrupted JSON and unsupported schemaVersion must fail cleanly
    const badSyntax = sharedSnapshotManager.validateImportJson('{not json');
    expect(badSyntax.ok).toBe(false);

    const wrongVersion = sharedSnapshotManager.validateImportJson(
      JSON.stringify({ ...checkpoint, schemaVersion: 99 }),
    );
    expect(wrongVersion.ok).toBe(false);

    const missingFields = sharedSnapshotManager.validateImportJson(
      JSON.stringify({ schemaVersion: 1, id: 'broken' }),
    );
    expect(missingFields.ok).toBe(false);

    const validImport = sharedSnapshotManager.validateImportJson(JSON.stringify(checkpoint));
    expect(validImport.ok).toBe(true);

    await manager.disposeSandbox(sbx.id);
  });
});
