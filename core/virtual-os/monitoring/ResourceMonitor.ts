import type { TelemetrySample } from '@/core/virtual-os/core/types';

const MAX_HISTORY = 24;

export class ResourceMonitor {
  private history: TelemetrySample[] = [];
  private sampleCounter = 0;

  public reset(): void {
    this.history = [];
    this.sampleCounter = 0;
  }

  public recordSample(input: {
    processCpuSum: number;
    processMemorySumMb: number;
    storageUsedBytes: number;
    storageTotalBytes: number;
    processCount: number;
    activeServiceCount: number;
    packetCount: number;
  }): TelemetrySample {
    this.sampleCounter += 1;
    const cpuPercent = Number(Math.min(98, Math.max(2.1, input.processCpuSum + 1.8)).toFixed(1));
    const memoryUsedMb = Math.min(2048, Math.max(128, Math.round(input.processMemorySumMb + 148)));

    const sample: TelemetrySample = {
      timestampMs: Date.now(),
      cpuPercent,
      memoryUsedMb,
      memoryTotalMb: 2048,
      storageUsedBytes: input.storageUsedBytes,
      storageTotalBytes: input.storageTotalBytes,
      processCount: input.processCount,
      activeServiceCount: input.activeServiceCount,
      packetCount: input.packetCount,
    };

    this.history.push(sample);
    if (this.history.length > MAX_HISTORY) {
      this.history = this.history.slice(this.history.length - MAX_HISTORY);
    }
    return sample;
  }

  public getHistory(): TelemetrySample[] {
    return [...this.history];
  }

  public getLatest(): TelemetrySample | null {
    return this.history[this.history.length - 1] ?? null;
  }

  public getSampleCount(): number {
    return this.sampleCounter;
  }
}
