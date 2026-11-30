'use client';

import React from 'react';
import { AlertTriangle, Cpu, CheckCircle2 } from 'lucide-react';
import type { DeviceId } from '@/types/device';
import type { ProtocolLabMetadata } from '@/core/protocol-labs/types';
import type {
  ModuleCompatibilityResult,
  SimulationSessionSnapshot,
} from '@/core/simulation/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface VirtualDevicePanelProps {
  lab: ProtocolLabMetadata;
  deviceId: DeviceId;
  compatibility: ModuleCompatibilityResult | null;
  sessionSnapshot: SimulationSessionSnapshot | null;
  onSelectDevice: (id: DeviceId) => void;
}

export function VirtualDevicePanel({
  lab,
  deviceId,
  compatibility,
  sessionSnapshot,
  onSelectDevice,
}: VirtualDevicePanelProps) {
  const display = sessionSnapshot?.peripherals.display;
  const compatible = compatibility?.compatible ?? true;

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Cpu className="h-4 w-4 text-primary shrink-0" />
          <span>Virtual Device Target</span>
        </div>
        <div className="inline-flex rounded border border-border bg-background p-0.5">
          {(['flipper-zero', 'flipper-one'] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectDevice(id)}
              aria-pressed={deviceId === id}
              className={cn(
                'px-2.5 py-1 text-[11px] font-mono rounded-xs cursor-pointer transition-colors',
                deviceId === id
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {id === 'flipper-zero' ? 'Flipper Zero' : 'Flipper One'}
            </button>
          ))}
        </div>
      </div>

      {/* Compatibility & Hardware vs Simulator distinction */}
      <div
        className={cn(
          'rounded-md border px-3 py-2 text-xs space-y-1',
          compatible
            ? 'border-emerald-500/35 bg-emerald-950/15 text-emerald-300'
            : 'border-amber-500/40 bg-amber-950/20 text-amber-300',
        )}
      >
        <div className="flex items-center gap-1.5 font-mono font-semibold">
          {compatible ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>
            {compatible
              ? `Capability Verified (${lab.requiredCapabilities.join(', ')})`
              : `Incompatible Capability on ${deviceId}`}
          </span>
        </div>
        {!compatible && compatibility?.reason && (
          <div className="space-y-2">
            <p className="text-[11px] text-amber-200/90 leading-relaxed">{compatibility.reason}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onSelectDevice(lab.defaultDeviceId)}
            >
              Switch to Compatible Device ({lab.defaultDeviceId})
            </Button>
          </div>
        )}
      </div>

      {/* Live Virtual Display Mirror */}
      {display && (
        <div className="rounded border border-border bg-[#0A0F14] p-3 font-mono text-[11px] space-y-1 text-emerald-300">
          <div className="flex items-center justify-between border-b border-emerald-950/60 pb-1 text-[10px] text-emerald-400/80">
            <span>{display.screenTitle}</span>
            <span>{display.resolutionLabel.split(' ')[0]}</span>
          </div>
          {display.lines.map((line, i) => (
            <div key={i} className="truncate text-emerald-200">
              {line}
            </div>
          ))}
        </div>
      )}

      {/* Distinction: Physical Hardware vs Simulator Capability vs Implemented Scope */}
      <div className="divide-y divide-border text-[11px] border-t border-border pt-2">
        <div className="py-1.5 space-y-0.5">
          <div className="text-muted-foreground font-medium">Hardware Capability</div>
          <div className="text-foreground/90">{lab.hardwareVsSimulatorNote.hardwareCapability}</div>
        </div>
        <div className="py-1.5 space-y-0.5">
          <div className="text-muted-foreground font-medium">Simulator Capability</div>
          <div className="text-foreground/90">{lab.hardwareVsSimulatorNote.simulatorCapability}</div>
        </div>
        <div className="py-1.5 space-y-0.5">
          <div className="text-muted-foreground font-medium">Implemented Scope</div>
          <div className="text-foreground/90">{lab.hardwareVsSimulatorNote.implementedScope}</div>
        </div>
      </div>
    </div>
  );
}
