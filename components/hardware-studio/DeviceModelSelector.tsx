'use client';

import React, { useRef } from 'react';
import { ExternalLink, FileBox, Upload, AlertTriangle } from 'lucide-react';
import { DeviceId } from '@/types/device';
import { getHardwareModelProvenance, VERIFICATION_LABELS } from '@/core/hardware-studio';
import { cn } from '@/lib/utils';

interface DeviceModelSelectorProps {
  activeDeviceId: DeviceId;
  customGlbUrl: string | null;
  customGlbName: string | null;
  simulatedLoadError: boolean;
  onSelectDevice: (deviceId: DeviceId) => void;
  onLoadCustomGlb: (url: string, name: string) => void;
  onClearCustomGlb: () => void;
  onTriggerErrorTest: () => void;
}

export function DeviceModelSelector({
  activeDeviceId,
  customGlbUrl,
  customGlbName,
  simulatedLoadError,
  onSelectDevice,
  onLoadCustomGlb,
  onClearCustomGlb,
  onTriggerErrorTest,
}: DeviceModelSelectorProps) {
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const provenance = getHardwareModelProvenance(activeDeviceId);
  const certaintyMeta = VERIFICATION_LABELS[provenance.dimensionsCertainty];

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.glb') && !lowerName.endsWith('.gltf')) {
      setUploadError('Unsupported model format. Choose a .glb or .gltf file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('Model file exceeds the 25 MB browser WebGL safety limit.');
      return;
    }
    setUploadError(null);
    if (customGlbUrl) {
      URL.revokeObjectURL(customGlbUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    onLoadCustomGlb(objectUrl, file.name);
  };

  const handleClearCustom = () => {
    setUploadError(null);
    if (customGlbUrl && customGlbUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customGlbUrl);
    }
    onClearCustomGlb();
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="space-y-1">
        <div className="text-xs font-medium text-muted-foreground">Virtual Hardware Model</div>
        <div className="grid grid-cols-2 gap-1.5 rounded-md border border-border bg-background p-1">
          {(
            [
              { id: 'flipper-zero', label: 'Flipper Zero' },
              { id: 'flipper-one', label: 'Flipper One' },
            ] as const
          ).map((item) => {
            const active = activeDeviceId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDevice(item.id)}
                className={cn(
                  'py-2 px-2.5 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Model Classification & Provenance Summary */}
      <div className="border-t border-border pt-3 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Model Basis</span>
          <span className="font-mono text-amber-400">Approximate Model</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Dimensions</span>
          <span className="font-mono tabular-nums text-foreground">
            {provenance.dimensionsMm.width} × {provenance.dimensionsMm.height} ×{' '}
            {provenance.dimensionsMm.depth} mm
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Dimensions Spec</span>
          <span className={cn('font-mono', certaintyMeta.toneClass)}>{certaintyMeta.label}</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
          {provenance.attributionNotice}
        </p>
      </div>

      {/* Source Repositories Attribution */}
      <div className="border-t border-border pt-3 space-y-2">
        <div className="text-xs font-medium text-foreground">Official Source Provenance</div>
        <div className="space-y-2">
          {provenance.sourceRepositories.map((repo) => (
            <div key={repo.name} className="text-[11px] space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-foreground truncate">{repo.name}</span>
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${repo.name}`}
                  className="text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Ref</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="text-muted-foreground">
                {repo.license} · {repo.formats.join(', ')}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Optional Local GLB Inspection & Fallback Test */}
      <div className="border-t border-border pt-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-foreground flex items-center gap-1.5">
            <FileBox className="h-3.5 w-3.5 text-primary" />
            <span>GLB Pipeline Inspector</span>
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Inspect local GLB file"
        />

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded border border-border bg-background px-2.5 py-1.5 text-[11px] text-foreground hover:bg-secondary cursor-pointer"
          >
            <Upload className="h-3 w-3" />
            <span>Inspect Local GLB</span>
          </button>

          {customGlbUrl ? (
            <button
              type="button"
              onClick={handleClearCustom}
              className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-2.5 py-1.5 text-[11px] text-foreground hover:bg-accent cursor-pointer"
            >
              Restore Assembly
            </button>
          ) : (
            <button
              type="button"
              onClick={onTriggerErrorTest}
              disabled={simulatedLoadError}
              className="inline-flex items-center gap-1 rounded border border-border bg-background px-2.5 py-1.5 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-50"
            >
              <AlertTriangle className="h-3 w-3" />
              <span>Test Load Fallback</span>
            </button>
          )}
        </div>

        {customGlbName && (
          <div className="text-[11px] font-mono text-emerald-400 truncate">
            Loaded: {customGlbName}
          </div>
        )}
        {uploadError && (
          <div role="alert" className="text-[11px] font-mono text-amber-400">
            {uploadError}
          </div>
        )}
      </div>
    </div>
  );
}
