'use client';

import React from 'react';
import { ShieldCheck, Cpu, FlaskConical, Ban } from 'lucide-react';
import type { CapabilityTier } from '@/core/electronics/types';
import { cn } from '@/lib/utils';

const TIER_CONFIG: Record<
  CapabilityTier,
  { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  'verified-hardware': {
    label: 'Verified Reference',
    className: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300',
    Icon: ShieldCheck,
  },
  simulated: {
    label: 'Simulated Model',
    className: 'border-sky-500/40 bg-sky-950/30 text-sky-300',
    Icon: Cpu,
  },
  conceptual: {
    label: 'Conceptual Sandbox',
    className: 'border-amber-500/40 bg-amber-950/30 text-amber-300',
    Icon: FlaskConical,
  },
  unsupported: {
    label: 'Unsupported',
    className: 'border-red-500/40 bg-red-950/30 text-red-300',
    Icon: Ban,
  },
};

export function CapabilityTierBadge({ tier }: { tier: CapabilityTier }) {
  const cfg = TIER_CONFIG[tier];
  const Icon = cfg.Icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] whitespace-nowrap',
        cfg.className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}
