'use client';

import React from 'react';
import {
  RotateCcw,
  Layers,
  Maximize2,
  Minimize2,
  RefreshCw,
} from 'lucide-react';
import { DeviceId } from '@/types/device';
import { CameraPresetId } from '@/core/hardware-studio/types';
import { getCameraPresetsForDevice } from '@/core/hardware-studio';
import { cn } from '@/lib/utils';

interface ModelToolbarProps {
  deviceId: DeviceId;
  activePreset: CameraPresetId;
  explodedView: boolean;
  explodeSupported: boolean;
  explodeDisabledReason?: string;
  autoRotate: boolean;
  isFullscreen: boolean;
  onSelectPreset: (preset: CameraPresetId) => void;
  onToggleExploded: () => void;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  onToggleFullscreen: () => void;
}

export function ModelToolbar({
  deviceId,
  activePreset,
  explodedView,
  explodeSupported,
  explodeDisabledReason,
  autoRotate,
  isFullscreen,
  onSelectPreset,
  onToggleExploded,
  onToggleAutoRotate,
  onResetCamera,
  onToggleFullscreen,
}: ModelToolbarProps) {
  const presets = getCameraPresetsForDevice(deviceId).filter((p) => p.id !== 'iso');

  return (
    <div
      role="toolbar"
      aria-label="3D Viewport Camera and Assembly Toolbar"
      className="rounded-lg border border-border bg-card p-2.5 flex flex-wrap items-center justify-between gap-2"
    >
      {/* Camera angle presets */}
      <div className="flex items-center gap-1 flex-wrap">
        {presets.map((preset) => {
          const active = activePreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={active}
              className={cn(
                'h-9 px-2.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0',
                active
                  ? 'bg-secondary text-foreground border border-primary/50'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent',
              )}
            >
              {preset.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Assembly & Viewer Actions */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={onToggleExploded}
          disabled={!explodeSupported}
          aria-pressed={explodedView}
          title={explodeSupported ? 'Toggle exploded assembly view' : explodeDisabledReason}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
            !explodeSupported
              ? 'border-border bg-background text-muted-foreground opacity-50 cursor-not-allowed'
              : explodedView
                ? 'border-primary/60 bg-primary/15 text-emerald-300 cursor-pointer'
                : 'border-border bg-background text-foreground hover:bg-secondary cursor-pointer',
          )}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{explodedView ? 'Assemble' : 'Explode View'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoRotate}
          aria-pressed={autoRotate}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded border px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0',
            autoRotate
              ? 'border-primary/60 bg-secondary text-emerald-300'
              : 'border-border bg-background text-muted-foreground hover:text-foreground',
          )}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Auto-Rotate</span>
        </button>

        <button
          type="button"
          onClick={onResetCamera}
          className="inline-flex h-9 items-center gap-1.5 rounded border border-border bg-secondary px-3 text-xs font-medium text-foreground hover:bg-accent cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset View</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen viewport' : 'Enter fullscreen viewport'}
          className="inline-flex h-9 items-center gap-1.5 rounded border border-border bg-background px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
