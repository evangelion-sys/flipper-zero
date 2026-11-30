'use client';

import React, { useMemo } from 'react';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import type { ElectronicsLabId } from '@/core/electronics/types';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { Button } from '@/components/ui/button';

interface ElectronicsHistoryPanelProps {
  labId: ElectronicsLabId;
  onReplaySeed: (seed: number) => void;
}

export function ElectronicsHistoryPanel({ labId, onReplaySeed }: ElectronicsHistoryPanelProps) {
  const allHistory = useProtocolProgressStore((state) => state.progress.history);
  const history = useMemo(
    () => allHistory.filter((item) => item.labId === labId),
    [allHistory, labId],
  );
  const clearLabHistory = useProtocolProgressStore((state) => state.clearLabHistory);

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <History className="h-4 w-4 text-primary shrink-0" />
          <span>Experiment History ({history.length})</span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={history.length === 0}
          onClick={() => clearLabHistory(labId)}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear History</span>
        </Button>
      </div>

      {history.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground">
          No recorded actions for this lab yet. Execute an experiment or check a challenge to log entries locally.
        </div>
      ) : (
        <div className="divide-y divide-border max-h-72 overflow-y-auto">
          {history.map((item) => (
            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0 space-y-0.5">
                <div className="text-foreground font-medium truncate">{item.actionSummary}</div>
                <div className="font-mono text-[11px] text-muted-foreground">
                  {item.deviceId} · seed {item.seed} · {new Date(item.timestampIso).toLocaleTimeString()}
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onReplaySeed(item.seed)}
              >
                <RotateCcw className="h-3 w-3" />
                <span>Replay</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
