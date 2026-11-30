'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ProtocolLabMetadata } from '@/core/protocol-labs/types';

interface SafetyNoticeProps {
  lab: ProtocolLabMetadata;
}

export function SafetyNotice({ lab }: SafetyNoticeProps) {
  return (
    <div
      role="note"
      aria-label="Safety boundary and synthetic isolation notice"
      className="rounded-lg border border-emerald-500/35 bg-emerald-950/15 p-4 space-y-2 text-xs"
    >
      <div className="flex items-center gap-2 font-mono font-semibold text-emerald-300">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>SYNTHETIC SIMULATION BOUNDARY · EDUCATIONAL ONLY</span>
      </div>
      <p className="text-muted-foreground leading-relaxed">{lab.safetyBoundarySummary}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-amber-300/90">
        {lab.prohibitedActions.map((item) => (
          <span key={item}>× No {item}</span>
        ))}
      </div>
    </div>
  );
}
