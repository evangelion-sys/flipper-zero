'use client';

import React from 'react';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';
import { DeviceId } from '@/types/device';
import { ModelLayerId } from '@/core/hardware-studio/types';
import {
  CATEGORY_LABELS,
  getComponentsForDevice,
  getSupportedLayersForDevice,
  VERIFICATION_LABELS,
} from '@/core/hardware-studio';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

interface LayerPanelProps {
  deviceId: DeviceId;
  layerVisibility: Record<ModelLayerId, boolean>;
  selectedComponentId: string | null;
  disabled?: boolean;
  onToggleLayer: (layerId: ModelLayerId) => void;
  onResetLayers: () => void;
  onSelectComponent: (componentId: string) => void;
}

export function LayerPanel({
  deviceId,
  layerVisibility,
  selectedComponentId,
  disabled = false,
  onToggleLayer,
  onResetLayers,
  onSelectComponent,
}: LayerPanelProps) {
  const layers = getSupportedLayersForDevice(deviceId);
  const components = getComponentsForDevice(deviceId);

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-semibold text-foreground">Model Layers</h2>
          <p className="text-[11px] text-muted-foreground">
            {disabled
              ? 'Layer controls disabled for external single-mesh GLB.'
              : `${layers.length} supported assembly layers`}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetLayers}
          disabled={disabled}
          className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Show All</span>
        </button>
      </div>

      <div className="divide-y divide-border border-t border-border">
        {layers.map((layer) => {
          const isVisible = layerVisibility[layer.id];
          return (
            <div key={layer.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor={`layer-toggle-${layer.id}`}
                  className="text-xs font-medium text-foreground flex items-center gap-1.5 cursor-pointer"
                >
                  {isVisible ? (
                    <Eye className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  )}
                  <span className="truncate">{layer.label}</span>
                </label>
                <p className="text-[11px] text-muted-foreground line-clamp-1">{layer.description}</p>
              </div>
              <Switch
                id={`layer-toggle-${layer.id}`}
                checked={isVisible}
                disabled={disabled}
                onCheckedChange={() => onToggleLayer(layer.id)}
              />
            </div>
          );
        })}
      </div>

      {/* Interactive Component Directory */}
      <div className="border-t border-border pt-3 space-y-2">
        <div className="text-xs font-medium text-foreground">
          Selectable Components ({components.length})
        </div>
        <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
          {components.map((comp) => {
            const active = selectedComponentId === comp.id;
            const layerVisible = layerVisibility[comp.layerId];
            const ver = VERIFICATION_LABELS[comp.verificationStatus];
            return (
              <button
                key={comp.id}
                type="button"
                disabled={disabled || !layerVisible}
                onClick={() => onSelectComponent(comp.id)}
                aria-pressed={active}
                className={cn(
                  'w-full rounded px-2.5 py-2 text-left transition-colors border flex items-center justify-between gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                  active
                    ? 'border-primary/60 bg-secondary text-foreground'
                    : 'border-transparent hover:bg-secondary/60 text-muted-foreground hover:text-foreground',
                )}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-foreground truncate">{comp.name}</div>
                  <div className="text-[10px] font-mono text-muted-foreground truncate">
                    {CATEGORY_LABELS[comp.category]}
                  </div>
                </div>
                <span className={cn('text-[10px] font-mono shrink-0', ver.toneClass)}>
                  {ver.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
