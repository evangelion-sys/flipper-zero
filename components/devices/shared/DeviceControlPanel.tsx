'use client';

import React from 'react';
import { Power, RotateCcw, BatteryCharging, Battery, Keyboard } from 'lucide-react';
import { DevicePowerState, SyntheticDeviceStatus } from '@/core/devices/runtime/types';
import { formatBytes, formatUptime } from '@/components/devices/shared/formatters';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface DeviceControlPanelProps {
  deviceLabel: string;
  deviceName: string;
  powerState: DevicePowerState;
  status: SyntheticDeviceStatus;
  storageUsedBytes: number;
  lastFeedbackLabel: string | null;
  onPowerOn: () => void;
  onPowerOff: () => void;
  onRestart: () => void;
  onToggleCharging: () => void;
}

export function DeviceControlPanel({
  deviceLabel,
  deviceName,
  powerState,
  status,
  storageUsedBytes,
  lastFeedbackLabel,
  onPowerOn,
  onPowerOff,
  onRestart,
  onToggleCharging,
}: DeviceControlPanelProps) {
  const isPoweredOn = powerState === 'on';
  const isTransitioning =
    powerState === 'booting' || powerState === 'shutting-down' || powerState === 'restarting';

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Hardware Controls &amp; Status
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{status.simulatedLabel}</p>
        </div>
        <span
          className={cn(
            'font-mono text-xs whitespace-nowrap shrink-0',
            isPoweredOn
              ? 'text-emerald-400'
              : isTransitioning
                ? 'text-amber-400'
                : 'text-muted-foreground',
          )}
        >
          Power: {powerState}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {powerState === 'off' ? (
          <Button type="button" size="sm" onClick={onPowerOn} disabled={isTransitioning}>
            <Power className="h-3.5 w-3.5" />
            <span>Power On</span>
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onPowerOff}
            disabled={isTransitioning}
          >
            <Power className="h-3.5 w-3.5" />
            <span>Power Off</span>
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRestart}
          disabled={isTransitioning || powerState === 'off'}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restart</span>
        </Button>

        <Button type="button" size="sm" variant="outline" onClick={onToggleCharging}>
          {status.isCharging ? (
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Battery className="h-3.5 w-3.5" />
          )}
          <span>{status.isCharging ? 'Charging (Sim)' : 'Simulate Charge'}</span>
        </Button>
      </div>

      <div className="divide-y divide-border border-t border-border text-xs">
        <div className="py-2.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Active Profile</span>
          <span className="font-mono text-foreground">{deviceLabel}</span>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Device Name</span>
          <span className="font-mono text-foreground">{deviceName}</span>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Battery (Simulated)</span>
          <span className="font-mono tabular-nums text-foreground">
            {status.batteryPercent}% {status.isCharging ? '· Charging' : '· Discharging'}
          </span>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Uptime (Simulated)</span>
          <span className="font-mono tabular-nums text-foreground">
            {isPoweredOn ? formatUptime(status.uptimeSeconds) : '00:00 (Halted)'}
          </span>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Firmware Label</span>
          <span className="font-mono text-foreground">{status.firmwareLabel}</span>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-3">
          <span className="text-muted-foreground">Virtual Storage</span>
          <span className="font-mono tabular-nums text-foreground">
            {formatBytes(storageUsedBytes)} / {formatBytes(status.storageCapacityBytes)}
          </span>
        </div>
        {lastFeedbackLabel && (
          <div className="py-2.5 flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Last Input</span>
            <span className="font-mono text-emerald-400">{lastFeedbackLabel}</span>
          </div>
        )}
      </div>

      <div className="border-t border-border pt-3 space-y-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Keyboard className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Keyboard Controls (outside text inputs)</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
          <span>Arrows: Navigate</span>
          <span>Enter: Confirm</span>
          <span>Esc / Backspace: Back</span>
          <span>Alt+P: Toggle Power</span>
        </div>
      </div>
    </div>
  );
}
