'use client';

import dynamic from 'next/dynamic';
import type { HardwareModelViewerProps } from '@/components/hardware-studio/HardwareModelViewer';

export const DynamicHardwareViewer = dynamic<HardwareModelViewerProps>(
  () =>
    import('@/components/hardware-studio/HardwareModelViewer').then(
      (mod) => mod.HardwareModelViewer,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-[480px] sm:h-[540px] w-full items-center justify-center rounded-lg border border-border bg-card text-xs font-mono text-muted-foreground"
      >
        Initializing 3D Hardware Studio viewport...
      </div>
    ),
  },
);
