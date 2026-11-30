import { generateSyntheticTelemetryFrame } from '@/core/simulation/data/generators';
import { BaseSimulationModule } from '@/core/simulation/modules/SimulationModule';
import type { SimulationContext, SimulationModuleDescriptor } from '@/core/simulation/types';

export interface StorageOperationsState extends Record<string, unknown> {
  lastCreatedFileId: string | null;
  lastCreatedFileName: string | null;
  operationsCount: number;
  usedBytes: number;
  capacityBytes: number;
}

export class StorageOperationsModule extends BaseSimulationModule<StorageOperationsState> {
  public readonly descriptor: SimulationModuleDescriptor = {
    id: 'storage-operations',
    name: 'Virtual Storage & Artifact Validator',
    version: '1.0.0',
    description:
      'Creates, updates, inspects, and cleans up deterministic synthetic telemetry logs in the sandboxed virtual filesystem.',
    supportedDevices: ['flipper-zero', 'flipper-one'],
    requiredCapabilities: [],
    requiredPeripherals: ['storage', 'display'],
    defaultMode: 'interactive',
    syntheticOnly: true,
  };

  private lastCreatedFileId: string | null = null;
  private lastCreatedFileName: string | null = null;
  private operationsCount = 0;

  protected onInitialize(context: SimulationContext): void {
    this.lastCreatedFileId = null;
    this.lastCreatedFileName = null;
    this.operationsCount = 0;
    this.renderDisplay(context);
  }

  protected onStart(context: SimulationContext): void {
    this.writeSampleLog(context);
  }

  protected onStop(_context: SimulationContext): void {
    // Interactive module: keeps written virtual filesystem state intact until reset or deleted
  }

  protected onReset(context: SimulationContext): void {
    this.lastCreatedFileId = null;
    this.lastCreatedFileName = null;
    this.operationsCount = 0;
    context.peripherals.storage.reset();
    this.renderDisplay(context);
  }

  public triggerAction(action: string, _payload?: Record<string, unknown>): void {
    if (!this.context) return;

    if (action === 'write-sample') {
      this.writeSampleLog(this.context);
      return;
    }

    if (action === 'delete-last' && this.lastCreatedFileId) {
      const deletedName = this.lastCreatedFileName ?? this.lastCreatedFileId;
      this.context.peripherals.storage.deleteNode(this.lastCreatedFileId);
      this.lastCreatedFileId = null;
      this.lastCreatedFileName = null;
      this.operationsCount += 1;
      this.context.log('info', `Cleaned up virtual artifact ${deletedName}`);
      this.renderDisplay(this.context);
    }
  }

  public getState(): StorageOperationsState {
    const storage = this.context?.peripherals.storage.getState();
    return {
      lastCreatedFileId: this.lastCreatedFileId,
      lastCreatedFileName: this.lastCreatedFileName,
      operationsCount: this.operationsCount,
      usedBytes: storage?.usedBytes ?? 0,
      capacityBytes: storage?.capacityBytes ?? 0,
    };
  }

  private writeSampleLog(context: SimulationContext): void {
    const step = this.operationsCount + 1;
    const frame = generateSyntheticTelemetryFrame(context.prng.initialSeed, step, context.deviceId);
    const filename = `sim_trace_${context.prng.initialSeed}_${step}.log`;
    const body = [
      `# FLIPPER LAB Synthetic Simulation Artifact`,
      `device=${context.deviceId}`,
      `seed=${frame.seed}`,
      `step=${frame.step}`,
      `sample_hex=${frame.sampleHex}`,
      `voltage_mv=${frame.voltageMillivolts}`,
      `temp_c=${frame.temperatureCelsius}`,
      `synthetic=true`,
    ].join('\n');

    const created = context.peripherals.storage.createTextFile('dir-logs', filename, body);
    this.lastCreatedFileId = created.id;
    this.lastCreatedFileName = created.name;
    this.operationsCount += 1;

    context.emit('experiment:completed', {
      sessionId: context.sessionId,
      deviceId: context.deviceId,
      moduleId: this.descriptor.id,
      summary: `Wrote synthetic VFS trace ${created.name} (${created.sizeBytes} B)`,
      synthetic: true,
    });

    this.renderDisplay(context);
  }

  private renderDisplay(context: SimulationContext): void {
    const storage = context.peripherals.storage.getState();
    context.peripherals.display.writeScreen('Virtual Storage (Sim)', [
      `Used: ${storage.usedBytes} / ${storage.capacityBytes} B`,
      `Files/Dirs: ${storage.nodeCount}`,
      `Last File: ${this.lastCreatedFileName ?? 'None'}`,
    ]);
  }
}
