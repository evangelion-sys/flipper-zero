'use client';

import React from 'react';
import { Terminal } from 'lucide-react';
import type { SimulationLogEntry } from '@/core/simulation/types';
import { cn } from '@/lib/utils';

export function SimulationConsole({ logs }: { logs: SimulationLogEntry[] }) {
  const recent = [...logs].reverse().slice(0, 30);

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Terminal className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Simulation Activity Console</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
          {recent.length} entries
        </span>
      </div>

      {recent.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground font-mono">
          No events emitted in this session yet.
        </div>
      ) : (
        <div className="divide-y divide-border max-h-56 overflow-y-auto font-mono text-[11px]">
          {recent.map((entry) => (
            <div key={entry.id} className="py-1.5 flex items-start justify-between gap-2">
              <div className="min-w-0 flex items-start gap-2">
                <span
                  className={cn(
                    'uppercase shrink-0 w-10',
                    entry.level === 'error'
                      ? 'text-red-400'
                      : entry.level === 'warn'
                        ? 'text-amber-400'
                        : 'text-emerald-400',
                  )}
                >
                  {entry.level}
                </span>
                <span className="text-foreground break-words">{entry.message}</span>
              </div>
              <span className="text-muted-foreground shrink-0 tabular-nums">#{entry.sequence}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
