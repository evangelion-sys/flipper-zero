'use client';

import React, { useMemo, useState } from 'react';
import { History, ChevronDown, ChevronRight } from 'lucide-react';
import type {
  DiagnosticSeverity,
  InvestigationTimelineEvent,
} from '@/core/diagnostics/DiagnosticsService';
import { cn } from '@/lib/utils';

export function InvestigationTimelinePanel({
  events,
  title = 'Investigation Timeline',
}: {
  events: InvestigationTimelineEvent[];
  title?: string;
}) {
  const [severityFilter, setSeverityFilter] = useState<'all' | DiagnosticSeverity>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const categories = useMemo(() => {
    return Array.from(new Set(events.map((e) => e.category)));
  }, [events]);

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (severityFilter !== 'all' && e.severity !== severityFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      return true;
    });
  }, [categoryFilter, events, severityFilter]);

  return (
    <section
      aria-label="Investigation timeline"
      className="rounded-lg border border-border bg-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-emerald-400" />
          <h3 className="font-display text-base font-semibold text-foreground">
            {title} ({filtered.length})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter timeline severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'all' | DiagnosticSeverity)}
            className="rounded border border-border bg-background px-2 py-1 font-mono text-foreground"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warn">Warning</option>
            <option value="error">Error</option>
          </select>

          <select
            aria-label="Filter timeline category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded border border-border bg-background px-2 py-1 font-mono text-foreground"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded">
          No recorded investigation events match the active filter.
        </div>
      ) : (
        <div className="divide-y divide-border rounded border border-border bg-background/60 max-h-80 overflow-y-auto font-mono text-[11px]">
          {filtered.map((evt) => {
            const expanded = expandedId === evt.id;
            const hasPayload = Boolean(evt.payloadSummary && Object.keys(evt.payloadSummary).length > 0);
            return (
              <div key={evt.id} className="p-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        'uppercase w-10 shrink-0',
                        evt.severity === 'error'
                          ? 'text-red-400'
                          : evt.severity === 'warn'
                            ? 'text-amber-400'
                            : 'text-emerald-400',
                      )}
                    >
                      {evt.severity}
                    </span>
                    <span className="text-sky-300 shrink-0">[{evt.category}]</span>
                    {evt.moduleId && (
                      <span className="text-muted-foreground shrink-0">{evt.moduleId}</span>
                    )}
                    <span className="text-foreground truncate">{evt.description}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-muted-foreground tabular-nums">
                    <span>{new Date(evt.timestampMs).toLocaleTimeString()}</span>
                    {hasPayload && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : evt.id)}
                        className="inline-flex items-center gap-0.5 text-emerald-400 hover:underline cursor-pointer"
                      >
                        {expanded ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronRight className="h-3 w-3" />
                        )}
                        <span>Payload</span>
                      </button>
                    )}
                  </div>
                </div>

                {expanded && hasPayload && (
                  <pre className="rounded border border-border bg-card p-2 text-[11px] text-slate-300 overflow-x-auto">
                    {JSON.stringify(evt.payloadSummary, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
