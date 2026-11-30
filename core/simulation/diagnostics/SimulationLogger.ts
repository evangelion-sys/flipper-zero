import type {
  DeviceId,
  SimulationEventType,
  SimulationLogEntry,
  SimulationLogLevel,
} from '@/core/simulation/types';

export interface LogFilter {
  level?: SimulationLogLevel;
  sessionId?: string;
  deviceId?: DeviceId;
  eventType?: SimulationEventType;
  search?: string;
}

export class SimulationLogger {
  private readonly entries: SimulationLogEntry[] = [];
  private sequence = 0;
  private maxEntries: number;

  constructor(maxEntries = 500) {
    this.maxEntries = Math.max(50, maxEntries);
  }

  public setMaxEntries(maxEntries: number): void {
    this.maxEntries = Math.max(50, maxEntries);
    if (this.entries.length > this.maxEntries) {
      this.entries.splice(0, this.entries.length - this.maxEntries);
    }
  }

  public record(
    entry: Omit<SimulationLogEntry, 'id' | 'sequence' | 'timestampMs'> & {
      timestampMs?: number;
    },
  ): SimulationLogEntry {
    this.sequence += 1;
    const item: SimulationLogEntry = {
      ...entry,
      id: `sim-log-${this.sequence}`,
      sequence: this.sequence,
      timestampMs: entry.timestampMs ?? Date.now(),
    };
    this.entries.push(item);
    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }
    return item;
  }

  public getLogs(filter?: LogFilter): SimulationLogEntry[] {
    if (!filter) {
      return [...this.entries];
    }

    const searchLower = filter.search?.trim().toLowerCase();
    return this.entries.filter((entry) => {
      if (filter.level && entry.level !== filter.level) return false;
      if (filter.sessionId && entry.sessionId !== filter.sessionId) return false;
      if (filter.deviceId && entry.deviceId !== filter.deviceId) return false;
      if (filter.eventType && entry.eventType !== filter.eventType) return false;
      if (searchLower) {
        const haystack = [
          entry.message,
          entry.eventType ?? '',
          entry.moduleId ?? '',
          entry.sessionId ?? '',
          entry.category,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(searchLower)) return false;
      }
      return true;
    });
  }

  public clear(): void {
    this.entries.length = 0;
  }

  public size(): number {
    return this.entries.length;
  }
}
