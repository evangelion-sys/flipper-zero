'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  HardDrive,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import {
  sharedDiagnosticsService,
  type DiagnosticSeverity,
} from '@/core/diagnostics/DiagnosticsService';
import { InvestigationTimelinePanel } from '@/components/phase9/InvestigationTimelinePanel';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function DiagnosticsCenterView() {
  const engine = useMemo(() => getSharedSimulationEngine(), []);
  const [tick, setTick] = useState(0);

  useSyncExternalStore(
    (cb) => {
      const u1 = sharedDiagnosticsService.subscribe(() => {
        setTick((t) => t + 1);
        cb();
      });
      const u2 = engine.subscribeSnapshot(() => {
        setTick((t) => t + 1);
        cb();
      });
      return () => {
        u1();
        u2();
      };
    },
    () => tick,
    () => 0,
  );

  const [severityFilter, setSeverityFilter] = useState<'all' | DiagnosticSeverity>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const engineSnap = engine.getSnapshot();
  const report = sharedDiagnosticsService.buildDiagnosticsReport(engineSnap);

  const moduleOptions = useMemo(() => {
    const ids = new Set<string>();
    for (const e of report.timelineEvents) {
      if (e.moduleId) ids.add(e.moduleId);
    }
    for (const l of report.engineLogs) {
      if (l.moduleId) ids.add(l.moduleId);
    }
    return Array.from(ids);
  }, [report.engineLogs, report.timelineEvents]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...report.timelineEvents].reverse().filter((evt) => {
      if (severityFilter !== 'all' && evt.severity !== severityFilter) return false;
      if (moduleFilter !== 'all' && evt.moduleId !== moduleFilter) return false;
      if (!q) return true;
      return [evt.description, evt.category, evt.moduleId ?? '', evt.scopeId, evt.sessionId ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [moduleFilter, report.timelineEvents, searchQuery, severityFilter]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...report.engineLogs].reverse().filter((l) => {
      if (severityFilter !== 'all' && l.level !== severityFilter) return false;
      if (moduleFilter !== 'all' && l.moduleId !== moduleFilter) return false;
      if (!q) return true;
      return [l.message, l.category, l.moduleId ?? '', l.sessionId ?? '', l.eventType ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [moduleFilter, report.engineLogs, searchQuery, severityFilter]);

  const handleExportDiagnostics = () => {
    const json = JSON.stringify(report, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flipper-lab-diagnostics-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyEntry = async (
    id: string,
    entry: {
      severity?: string;
      category?: string;
      moduleId?: string;
      sessionId?: string;
      description?: string;
      message?: string;
      timestampMs?: number;
    },
  ) => {
    const text = sharedDiagnosticsService.formatErrorForCopy(entry);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
  };

  const handleConfirmedClear = () => {
    sharedDiagnosticsService.clearTimeline({ confirmed: true });
    engine.clearLogs();
    setConfirmClearOpen(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
              <Activity className="h-4 w-4" />
              <span>PLATFORM DIAGNOSTICS CENTER · v{report.appVersion}</span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-foreground mt-0.5">
              System Health, Active Sessions &amp; Sanitized Logs
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Real-time simulation engine status, IndexedDB/localStorage health, snapshot metrics, and redacted event logs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleExportDiagnostics}>
              <Download className="h-3.5 w-3.5" />
              <span>Export Diagnostics JSON</span>
            </Button>
            {confirmClearOpen ? (
              <div className="flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-950/20 px-2.5 py-1 text-xs">
                <span className="text-amber-300 font-mono">Confirm clear?</span>
                <Button size="sm" onClick={handleConfirmedClear}>
                  Yes, Clear
                </Button>
                <Button size="sm" variant="outline" onClick={() => setConfirmClearOpen(false)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setConfirmClearOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Timeline &amp; Logs</span>
              </Button>
            )}
          </div>
        </div>

        {/* Real Platform Metrics Grid (Zero fabricated CPU/RAM/Uptime) */}
        <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-border rounded border border-border bg-background/60 text-xs">
          <div className="p-3.5 space-y-1">
            <div className="text-muted-foreground uppercase tracking-wider text-[10px]">
              Simulation Engine
            </div>
            <div className="font-mono font-semibold text-emerald-400">
              {report.engineInitialized ? 'INITIALIZED' : 'UNINITIALIZED'}
            </div>
            <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {report.registeredDeviceCount} devices · {report.registeredModuleCount} modules
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-muted-foreground uppercase tracking-wider text-[10px]">
              Session Lifecycle
            </div>
            <div className="font-mono font-semibold text-foreground tabular-nums">
              {report.activeSessionCount} Active
            </div>
            <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
              Created {report.sessionsCreated} · Disposed {report.sessionsDisposed}
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-muted-foreground uppercase tracking-wider text-[10px]">
              Snapshots
            </div>
            <div className="font-mono font-semibold text-foreground tabular-nums">
              {report.snapshotOps.createdCount} Saved · {report.snapshotOps.restoredCount} Restored
            </div>
            <div className="font-mono text-[11px] text-muted-foreground truncate">
              {report.snapshotOps.lastSnapshotLabel ?? 'None yet'}
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-muted-foreground uppercase tracking-wider text-[10px]">
              Persistence Health
            </div>
            <div className="font-mono font-semibold text-foreground flex items-center gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {report.persistence.localStorageAvailable ? 'LocalStorage OK' : 'Memory Fallback'}
              </span>
            </div>
            <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {report.persistence.indexedDbAvailable ? 'IndexedDB Ready' : 'Memory Store'} ·{' '}
              {report.persistence.recoveredCorruptionsCount} recovered ·{' '}
              {report.persistence.quotaExceededCount} quota warn
            </div>
          </div>

          <div className="p-3.5 space-y-1">
            <div className="text-muted-foreground uppercase tracking-wider text-[10px]">
              Error &amp; Privacy Guard
            </div>
            <div
              className={cn(
                'font-mono font-semibold tabular-nums',
                report.errorsRecorded > 0 ? 'text-amber-400' : 'text-emerald-400',
              )}
            >
              {report.errorsRecorded} Errors · {report.warningsRecorded} Warn
            </div>
            <div className="font-mono text-[11px] text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              <span>Secret keys redacted</span>
            </div>
          </div>
        </div>

        {/* Active Scenario & Sandbox Status Summary */}
        <div className="grid gap-4 md:grid-cols-2 text-xs">
          <div className="rounded border border-border bg-background/60 p-3.5 space-y-1.5">
            <div className="font-mono text-muted-foreground uppercase text-[10px]">
              Active Scenario Orchestrator
            </div>
            {report.activeScenario ? (
              <div className="space-y-0.5 font-mono">
                <div className="text-foreground font-semibold">{report.activeScenario.title}</div>
                <div className="text-emerald-400 tabular-nums">
                  Status: {report.activeScenario.status} · {report.activeScenario.completedTasks}/
                  {report.activeScenario.totalTasks} tasks
                </div>
              </div>
            ) : (
              <div className="text-muted-foreground font-mono">
                No scenario currently active in memory.
              </div>
            )}
          </div>

          <div className="rounded border border-border bg-background/60 p-3.5 space-y-1.5">
            <div className="font-mono text-muted-foreground uppercase text-[10px]">
              Sandbox Instances ({report.sandboxes.length})
            </div>
            {report.sandboxes.length === 0 ? (
              <div className="text-muted-foreground font-mono">
                No sandboxes created during this browser session.
              </div>
            ) : (
              <ul className="space-y-1 font-mono">
                {report.sandboxes.map((sbx) => (
                  <li key={sbx.id} className="flex items-center justify-between gap-2">
                    <span className="text-foreground truncate">{sbx.title}</span>
                    <span
                      className={
                        sbx.cleanupState === 'disposed' ? 'text-muted-foreground' : 'text-emerald-400'
                      }
                    >
                      {sbx.status} ({sbx.cleanupState})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="rounded-lg border border-border bg-card p-4 flex flex-wrap items-center gap-3 text-xs">
        <input
          type="text"
          aria-label="Search diagnostics logs and timeline"
          placeholder="Search diagnostics by message, module, or session..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 min-w-[200px] h-9 rounded border border-border bg-background px-3 text-foreground"
        />
        <select
          aria-label="Diagnostics severity filter"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'all' | DiagnosticSeverity)}
          className="h-9 rounded border border-border bg-background px-2.5 font-mono text-foreground"
        >
          <option value="all">All Severities</option>
          <option value="info">Info</option>
          <option value="warn">Warn</option>
          <option value="error">Error</option>
        </select>
        <select
          aria-label="Diagnostics module filter"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="h-9 rounded border border-border bg-background px-2.5 font-mono text-foreground"
        >
          <option value="all">All Modules</option>
          {moduleOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Investigation Timeline */}
      <InvestigationTimelinePanel events={filteredEvents} title="Platform Investigation Timeline" />

      {/* Engine Logs with Copy Error Details */}
      <section
        aria-label="Engine diagnostics log entries"
        className="rounded-lg border border-border bg-card p-5 space-y-3"
      >
        <h2 className="font-display text-base font-semibold text-foreground">
          Simulation Engine Logs ({filteredLogs.length})
        </h2>
        {filteredLogs.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded">
            No simulation engine logs match the current filter.
          </div>
        ) : (
          <div className="divide-y divide-border rounded border border-border bg-background/60 max-h-80 overflow-y-auto font-mono text-[11px]">
            {filteredLogs.slice(0, 100).map((entry) => (
              <div
                key={entry.id}
                className="p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'uppercase w-10 shrink-0',
                      entry.level === 'error'
                        ? 'text-red-400'
                        : entry.level === 'warn'
                          ? 'text-amber-400'
                          : 'text-emerald-400',
                    )}
                  >
                    {entry.level}
                  </span>
                  <span className="text-muted-foreground shrink-0">[{entry.category}]</span>
                  {entry.moduleId && (
                    <span className="text-sky-300 shrink-0">{entry.moduleId}</span>
                  )}
                  <span className="text-foreground truncate">{entry.message}</span>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleCopyEntry(entry.id, {
                      severity: entry.level,
                      category: entry.category,
                      moduleId: entry.moduleId,
                      sessionId: entry.sessionId,
                      message: entry.message,
                      timestampMs: entry.timestampMs,
                    })
                  }
                >
                  {copiedId === entry.id ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
