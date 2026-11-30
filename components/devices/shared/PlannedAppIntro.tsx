'use client';

import React from 'react';
import { Clock, ArrowLeft, ShieldCheck } from 'lucide-react';
import { DeviceAppMeta } from '@/core/devices/runtime/types';
import { cn } from '@/lib/utils';

interface PlannedAppIntroProps<TId extends string> {
  app: DeviceAppMeta<TId>;
  compact?: boolean;
  onBack: () => void;
}

export function PlannedAppIntro<TId extends string>({
  app,
  compact = false,
  onBack,
}: PlannedAppIntroProps<TId>) {
  const info = app.explanation;

  if (compact) {
    return (
      <div className="h-full flex flex-col justify-between gap-2 text-[11px] leading-snug">
        <div className="space-y-1.5 overflow-y-auto pr-1">
          <div className="flex items-center justify-between gap-2 border-b border-current/20 pb-1">
            <span className="font-semibold uppercase tracking-wide">{app.name}</span>
            <span className="font-mono text-[10px] opacity-80">Planned</span>
          </div>
          {info ? (
            <>
              <p>
                <span className="font-semibold">Tech:</span> {info.whatItIs}
              </p>
              <p>
                <span className="font-semibold">Device role:</span> {info.realDevicePurpose}
              </p>
              <p>
                <span className="font-semibold">Simulator:</span> {info.futureSimulationScope}
              </p>
              <p className="font-mono text-[10px] opacity-85">Target: {info.targetPhase}</p>
            </>
          ) : (
            <p>This module is scheduled for {app.plannedPhase ?? 'a future phase'}.</p>
          )}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 self-start border border-current/35 px-2 py-0.5 text-[10px] font-medium hover:bg-current/10 cursor-pointer"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>Back</span>
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-between gap-4 p-4 sm:p-5 overflow-y-auto">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-400 font-mono">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{info?.targetPhase ?? app.plannedPhase ?? 'Future Phase'}</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mt-1">{app.name}</h3>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
        </div>

        {info && (
          <div className={cn('grid gap-3 sm:grid-cols-2 text-xs')}>
            <div className="rounded-md border border-border bg-background/60 p-3.5 space-y-1">
              <div className="font-medium text-foreground">What This Technology Is</div>
              <p className="text-muted-foreground leading-relaxed">{info.whatItIs}</p>
            </div>

            <div className="rounded-md border border-border bg-background/60 p-3.5 space-y-1">
              <div className="font-medium text-foreground">What the Real Device Uses It For</div>
              <p className="text-muted-foreground leading-relaxed">{info.realDevicePurpose}</p>
            </div>

            <div className="rounded-md border border-border bg-background/60 p-3.5 space-y-1 sm:col-span-2">
              <div className="font-medium text-foreground">
                What the Future Simulator Will Demonstrate
              </div>
              <p className="text-muted-foreground leading-relaxed">{info.futureSimulationScope}</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
        <span>
          Protocol execution is intentionally deferred from Phase 2; only synthetic educational
          simulations will be permitted in later phases.
        </span>
      </div>
    </div>
  );
}
