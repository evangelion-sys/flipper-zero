'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DeviceLanguage,
  OneDeviceSettings,
  ZeroDeviceSettings,
} from '@/core/devices/runtime/types';
import {
  LANGUAGE_LABELS,
  ONE_THEME_LABELS,
  ZERO_THEME_LABELS,
} from '@/stores/useDeviceRuntimeStore';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type DeviceSettingsFormProps =
  | {
      device: 'zero';
      settings: ZeroDeviceSettings;
      onUpdate: (patch: Partial<ZeroDeviceSettings>) => void;
      onReset: () => void;
      compact?: boolean;
    }
  | {
      device: 'one';
      settings: OneDeviceSettings;
      onUpdate: (patch: Partial<OneDeviceSettings>) => void;
      onReset: () => void;
      compact?: boolean;
    };

export function DeviceSettingsForm(props: DeviceSettingsFormProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const themeEntries =
    props.device === 'zero'
      ? Object.entries(ZERO_THEME_LABELS)
      : Object.entries(ONE_THEME_LABELS);

  return (
    <div className={cn('space-y-4', props.compact ? 'text-xs' : 'text-sm')}>
      <div className="space-y-1.5">
        <label
          htmlFor={`${props.device}-name-input`}
          className="block text-xs font-medium text-foreground"
        >
          Device Name
        </label>
        <input
          id={`${props.device}-name-input`}
          type="text"
          maxLength={32}
          value={props.settings.deviceName}
          onChange={(e) => props.onUpdate({ deviceName: e.target.value })}
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-xs font-mono text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor={`${props.device}-brightness`} className="font-medium text-foreground">
            Display Brightness
          </label>
          <span className="font-mono tabular-nums text-muted-foreground">
            {props.settings.brightness}%
          </span>
        </div>
        <input
          id={`${props.device}-brightness`}
          type="range"
          min={20}
          max={100}
          step={2}
          value={props.settings.brightness}
          onChange={(e) => props.onUpdate({ brightness: Number(e.target.value) })}
          className="w-full accent-emerald-500 cursor-pointer"
        />
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-medium text-foreground">Display Theme</div>
        <div className="grid grid-cols-3 gap-1.5">
          {themeEntries.map(([themeKey, label]) => {
            const active = props.settings.displayTheme === themeKey;
            return (
              <button
                key={themeKey}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (props.device === 'zero') {
                    props.onUpdate({
                      displayTheme: themeKey as ZeroDeviceSettings['displayTheme'],
                    });
                  } else {
                    props.onUpdate({
                      displayTheme: themeKey as OneDeviceSettings['displayTheme'],
                    });
                  }
                }}
                className={cn(
                  'rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer truncate',
                  active
                    ? 'border-primary bg-secondary text-foreground'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`${props.device}-language`}
          className="block text-xs font-medium text-foreground"
        >
          Language (Foundation)
        </label>
        <select
          id={`${props.device}-language`}
          value={props.settings.language}
          onChange={(e) => props.onUpdate({ language: e.target.value as DeviceLanguage })}
          className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {Object.entries(LANGUAGE_LABELS).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
        <div>
          <label htmlFor={`${props.device}-sound`} className="text-xs font-medium text-foreground">
            Simulated UI Sound
          </label>
          <p className="text-[11px] text-muted-foreground">Subtle browser audio click on buttons</p>
        </div>
        <Switch
          id={`${props.device}-sound`}
          checked={props.settings.soundEnabled}
          onCheckedChange={(checked) => props.onUpdate({ soundEnabled: checked })}
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <label htmlFor={`${props.device}-haptic`} className="text-xs font-medium text-foreground">
            Simulated Haptic Feedback
          </label>
          <p className="text-[11px] text-muted-foreground">Visual tactile pulse indicator</p>
        </div>
        <Switch
          id={`${props.device}-haptic`}
          checked={props.settings.hapticEnabled}
          onCheckedChange={(checked) => props.onUpdate({ hapticEnabled: checked })}
        />
      </div>

      <div className="border-t border-border pt-3 flex items-center justify-between gap-3">
        <span className="text-[11px] text-muted-foreground">
          Persisted locally in browser storage
        </span>
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger asChild>
            <Button type="button" size="sm" variant="outline">
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Device Settings</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reset Device Settings</DialogTitle>
              <DialogDescription>
                Restore brightness, theme, language, name, sound, and haptic preferences for this
                virtual device to defaults.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  props.onReset();
                  setConfirmOpen(false);
                }}
              >
                Confirm Reset
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
