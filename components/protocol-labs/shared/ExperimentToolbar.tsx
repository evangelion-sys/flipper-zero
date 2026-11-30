'use client';

import React from 'react';
import { Play, Pause, RotateCcw, Square, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SimulationLifecycleState } from '@/core/simulation/types';

interface ExperimentToolbarProps {
  lifecycleState: SimulationLifecycleState | null;
  seed: number;
  compatible: boolean;
  onChangeSeed: (seed: number) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onRepeatSeed: (seed: number) => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

export function ExperimentToolbar({
  lifecycleState,
  seed,
  compatible,
  onChangeSeed,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onRepeatSeed,
  primaryActionLabel,
  onPrimaryAction,
}: ExperimentToolbarProps) {
  const isRunning = lifecycleState === 'running';
  const isPaused = lifecycleState === 'paused';
  const canStart = compatible && (lifecycleState === 'initialized' || lifecycleState === 'stopped');

  return (
    <div className="rounded-lg border border-border bg-card p-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {primaryActionLabel && onPrimaryAction && (
          <Button
            type="button"
            size="sm"
            disabled={!compatible}
            onClick={onPrimaryAction}
          >
            <Play className="h-3.5 w-3.5" />
            <span>{primaryActionLabel}</span>
          </Button>
        )}

        <Button type="button" size="sm" variant="secondary" disabled={!canStart} onClick={onStart}>
          <Play className="h-3.5 w-3.5" />
          <span>Start Session</span>
        </Button>

        {isRunning ? (
          <Button type="button" size="sm" variant="outline" onClick={onPause}>
            <Pause className="h-3.5 w-3.5" />
            <span>Pause</span>
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!isPaused}
            onClick={onResume}
          >
            <Play className="h-3.5 w-3.5" />
            <span>Resume</span>
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!isRunning && !isPaused}
          onClick={onStop}
        >
          <Square className="h-3.5 w-3.5" />
          <span>Stop</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!compatible || !lifecycleState}
          onClick={onReset}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </Button>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <label htmlFor="lab-seed-field" className="text-muted-foreground font-mono">
          Seed:
        </label>
        <input
          id="lab-seed-field"
          type="number"
          value={seed}
          onChange={(e) => {
            const parsed = Number.parseInt(e.target.value, 10);
            if (Number.isFinite(parsed)) onChangeSeed(parsed);
          }}
          className="h-8 w-20 rounded border border-border bg-background px-2 font-mono text-xs text-foreground"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!compatible}
          onClick={() => onRepeatSeed(seed)}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Replay</span>
        </Button>
      </div>
    </div>
  );
}
