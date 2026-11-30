'use client';

import React from 'react';
import { CheckCircle2, Circle, CircleDot, Lock, PlayCircle } from 'lucide-react';
import type { LearningItemStatus } from '@/core/academy/types';
import { cn } from '@/lib/utils';

const STATUS_META: Record<
  LearningItemStatus,
  {
    label: string;
    textClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  locked: {
    label: 'Locked',
    textClass: 'text-slate-400',
    Icon: Lock,
  },
  available: {
    label: 'Available',
    textClass: 'text-sky-300',
    Icon: PlayCircle,
  },
  'not-started': {
    label: 'Not Started',
    textClass: 'text-slate-400',
    Icon: Circle,
  },
  'in-progress': {
    label: 'In Progress',
    textClass: 'text-amber-300',
    Icon: CircleDot,
  },
  completed: {
    label: 'Completed',
    textClass: 'text-emerald-400',
    Icon: CheckCircle2,
  },
};

export function StatusIndicator({
  status,
  className,
}: {
  status: LearningItemStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-mono text-xs whitespace-nowrap',
        meta.textClass,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
