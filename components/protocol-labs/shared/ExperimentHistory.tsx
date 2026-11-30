'use client';

import React, { useMemo } from 'react';
import { History, RotateCw, Trash2 } from 'lucide-react';
import type { ProtocolLabId } from '@/core/protocol-labs/types';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { Button } from '@/components/ui/button';

interface ExperimentHistoryProps {
  labId: ProtocolLabId;
  onReplaySeed: (seed: number) => void;
}

export function ExperimentHistory({ labId, onReplaySeed }: ExperimentHistoryProps) {
  const allHistory = useProtocolProgressStore((state) => state.progress.history);
  const history = useMemo(
    () => allHistory.filter((entry) => entry.labId === labId),
    [allHistory, labId],
  );
  const clearLabHistory = useProtocolProgressStore((state) => state.clearLabHistory);

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <History className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Lab Experiment History</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={history.length === 0}
          onClick={() => clearLabHistory(labId)}
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Clear</span>
        </Button>
      </div>

      {history.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground">
          No recorded actions for this laboratory yet. Run an experiment to record history.
        </div>
      ) : (
        <div className="divide-y divide-border max-h-60 overflow-y-auto text-xs">
          {history.map((item) => (
            <div key={item.id} className="py-2 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <div className="text-foreground truncate">{item.actionSummary}</div>
                <div className="font-mono text-[11px] text-muted-foreground">
                  {item.deviceId} · Seed {item.seed} · {item.timestampIso.slice(11, 19)}
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onReplaySeed(item.seed)}
              >
                <RotateCw className="h-3 w-3" />
                <span>Replay</span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
