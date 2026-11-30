import { z } from 'zod';
import type { SimulationEngineSnapshot, SimulationLogEntry } from '@/core/simulation/types';
import {
  getPersistenceHealth,
  sanitizeDiagnosticsPayload,
  type PersistenceHealthStatus,
} from '@/core/storage/localPersistence';

export const APP_VERSION = '1.0.0';

export type InvestigationEventCategory =
  | 'module-init'
  | 'state-change'
  | 'simulation-error'
  | 'validation-failure'
  | 'task-completed'
  | 'scenario-transition'
  | 'recovery-operation'
  | 'snapshot-created'
  | 'snapshot-restored'
  | 'fault-injected'
  | 'fault-cleared'
  | 'sandbox-lifecycle';

export type DiagnosticSeverity = 'info' | 'warn' | 'error';

export const InvestigationTimelineEventSchema = z.object({
  id: z.string(),
  sequence: z.number().int().positive(),
  timestampMs: z.number().nonnegative(),
  scopeId: z.string(),
  category: z.enum([
    'module-init',
    'state-change',
    'simulation-error',
    'validation-failure',
    'task-completed',
    'scenario-transition',
    'recovery-operation',
    'snapshot-created',
    'snapshot-restored',
    'fault-injected',
    'fault-cleared',
    'sandbox-lifecycle',
  ]),
  severity: z.enum(['info', 'warn', 'error']),
  moduleId: z.string().optional(),
  sessionId: z.string().optional(),
  description: z.string(),
  payloadSummary: z.record(z.string(), z.unknown()).optional(),
});

export type InvestigationTimelineEvent = z.infer<typeof InvestigationTimelineEventSchema>;

export interface DiagnosticsSnapshotStats {
  createdCount: number;
  restoredCount: number;
  lastSnapshotLabel: string | null;
  lastSnapshotAtMs: number | null;
}

export interface DiagnosticsSandboxSummary {
  id: string;
  title: string;
  deviceId: string;
  status: string;
  moduleIds: string[];
  cleanupState: 'active' | 'disposed';
}

export interface DiagnosticsScenarioSummary {
  scenarioId: string;
  title: string;
  status: string;
  completedTasks: number;
  totalTasks: number;
}

export interface PlatformDiagnosticsReport {
  generatedAtIso: string;
  appVersion: string;
  engineInitialized: boolean;
  engineDisposed: boolean;
  registeredDeviceCount: number;
  registeredModuleCount: number;
  activeSessionCount: number;
  sessionsCreated: number;
  sessionsDisposed: number;
  eventsPublished: number;
  errorsRecorded: number;
  warningsRecorded: number;
  persistence: PersistenceHealthStatus;
  snapshotOps: DiagnosticsSnapshotStats;
  activeScenario: DiagnosticsScenarioSummary | null;
  sandboxes: DiagnosticsSandboxSummary[];
  timelineEvents: InvestigationTimelineEvent[];
  engineLogs: SimulationLogEntry[];
}

export class DiagnosticsService {
  private events: InvestigationTimelineEvent[] = [];
  private seq = 0;
  private maxEvents = 400;
  private snapshotOps: DiagnosticsSnapshotStats = {
    createdCount: 0,
    restoredCount: 0,
    lastSnapshotLabel: null,
    lastSnapshotAtMs: null,
  };
  private activeScenario: DiagnosticsScenarioSummary | null = null;
  private sandboxes = new Map<string, DiagnosticsSandboxSummary>();
  private listeners = new Set<() => void>();

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const fn of this.listeners) {
      fn();
    }
  }

  public recordEvent(input: {
    scopeId: string;
    category: InvestigationEventCategory;
    severity: DiagnosticSeverity;
    moduleId?: string;
    sessionId?: string;
    description: string;
    payloadSummary?: Record<string, unknown>;
  }): InvestigationTimelineEvent {
    this.seq += 1;
    const evt: InvestigationTimelineEvent = {
      id: `diag-evt-${this.seq}`,
      sequence: this.seq,
      timestampMs: Date.now(),
      scopeId: input.scopeId,
      category: input.category,
      severity: input.severity,
      moduleId: input.moduleId,
      sessionId: input.sessionId,
      description: input.description,
      payloadSummary: input.payloadSummary
        ? sanitizeDiagnosticsPayload(input.payloadSummary)
        : undefined,
    };

    if (input.category === 'snapshot-created') {
      this.snapshotOps = {
        ...this.snapshotOps,
        createdCount: this.snapshotOps.createdCount + 1,
        lastSnapshotLabel: String(input.payloadSummary?.label ?? input.description),
        lastSnapshotAtMs: evt.timestampMs,
      };
    } else if (input.category === 'snapshot-restored') {
      this.snapshotOps = {
        ...this.snapshotOps,
        restoredCount: this.snapshotOps.restoredCount + 1,
        lastSnapshotLabel: String(input.payloadSummary?.label ?? input.description),
        lastSnapshotAtMs: evt.timestampMs,
      };
    }

    this.events = [evt, ...this.events].slice(0, this.maxEvents);
    this.notify();
    return evt;
  }

  public setActiveScenarioSummary(summary: DiagnosticsScenarioSummary | null): void {
    this.activeScenario = summary ? { ...summary } : null;
    this.notify();
  }

  public upsertSandboxSummary(summary: DiagnosticsSandboxSummary): void {
    this.sandboxes.set(summary.id, { ...summary, moduleIds: [...summary.moduleIds] });
    this.notify();
  }

  public listTimelineEvents(filter?: {
    scopeId?: string;
    severity?: DiagnosticSeverity | 'all';
    moduleId?: string;
    sessionId?: string;
    search?: string;
  }): InvestigationTimelineEvent[] {
    const q = filter?.search?.trim().toLowerCase() ?? '';
    return this.events.filter((e) => {
      if (filter?.scopeId && e.scopeId !== filter.scopeId) return false;
      if (filter?.severity && filter.severity !== 'all' && e.severity !== filter.severity) {
        return false;
      }
      if (filter?.moduleId && e.moduleId !== filter.moduleId) return false;
      if (filter?.sessionId && e.sessionId !== filter.sessionId) return false;
      if (q) {
        const hay = [
          e.description,
          e.category,
          e.moduleId ?? '',
          e.sessionId ?? '',
          e.scopeId,
          JSON.stringify(e.payloadSummary ?? {}),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  public clearTimeline(options: { confirmed: boolean; scopeId?: string }): boolean {
    if (!options.confirmed) return false;
    if (options.scopeId) {
      this.events = this.events.filter((e) => e.scopeId !== options.scopeId);
    } else {
      this.events = [];
    }
    this.notify();
    return true;
  }

  public formatErrorForCopy(entry: {
    severity?: string;
    category?: string;
    moduleId?: string;
    sessionId?: string;
    description?: string;
    message?: string;
    timestampMs?: number;
  }): string {
    const clean = sanitizeDiagnosticsPayload(entry);
    return JSON.stringify(
      {
        appVersion: APP_VERSION,
        timestampIso: clean.timestampMs ? new Date(clean.timestampMs).toISOString() : new Date().toISOString(),
        severity: clean.severity ?? 'error',
        category: clean.category ?? 'diagnostics',
        moduleId: clean.moduleId ?? 'n/a',
        sessionId: clean.sessionId ?? 'n/a',
        detail: clean.description ?? clean.message ?? 'No message',
      },
      null,
      2,
    );
  }

  public buildDiagnosticsReport(engineSnapshot: SimulationEngineSnapshot | null): PlatformDiagnosticsReport {
    return sanitizeDiagnosticsPayload({
      generatedAtIso: new Date().toISOString(),
      appVersion: APP_VERSION,
      engineInitialized: engineSnapshot?.initialized ?? false,
      engineDisposed: engineSnapshot?.disposed ?? false,
      registeredDeviceCount: engineSnapshot?.devices.length ?? 0,
      registeredModuleCount: engineSnapshot?.modules.length ?? 0,
      activeSessionCount: engineSnapshot?.sessions.length ?? 0,
      sessionsCreated: engineSnapshot?.metrics.sessionsCreated ?? 0,
      sessionsDisposed: engineSnapshot?.metrics.sessionsDisposed ?? 0,
      eventsPublished: engineSnapshot?.metrics.eventsPublished ?? 0,
      errorsRecorded: engineSnapshot?.metrics.errorsRecorded ?? 0,
      warningsRecorded: engineSnapshot?.metrics.warningsRecorded ?? 0,
      persistence: getPersistenceHealth(),
      snapshotOps: { ...this.snapshotOps },
      activeScenario: this.activeScenario ? { ...this.activeScenario } : null,
      sandboxes: Array.from(this.sandboxes.values()),
      timelineEvents: [...this.events],
      engineLogs: engineSnapshot?.recentLogs ? [...engineSnapshot.recentLogs] : [],
    });
  }
}

export const sharedDiagnosticsService = new DiagnosticsService();

let listenersInstalledCount = 0;

export function installGlobalDiagnosticsListeners(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  if (listenersInstalledCount > 0) {
    return () => {};
  }
  listenersInstalledCount += 1;

  const onWindowError = (event: ErrorEvent) => {
    sharedDiagnosticsService.recordEvent({
      scopeId: 'global-runtime',
      category: 'simulation-error',
      severity: 'error',
      description: event.message || 'Unhandled browser runtime error',
      payloadSummary: {
        filename: event.filename ? event.filename.split('/').slice(-2).join('/') : 'unknown',
        lineno: event.lineno ?? 0,
        colno: event.colno ?? 0,
      },
    });
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    const reason =
      event.reason instanceof Error
        ? event.reason.message
        : typeof event.reason === 'string'
          ? event.reason
          : 'Unhandled async promise rejection';
    sharedDiagnosticsService.recordEvent({
      scopeId: 'global-runtime',
      category: 'simulation-error',
      severity: 'error',
      description: reason,
      payloadSummary: {
        source: 'unhandledrejection',
      },
    });
  };

  window.addEventListener('error', onWindowError);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    listenersInstalledCount = Math.max(0, listenersInstalledCount - 1);
    window.removeEventListener('error', onWindowError);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}
