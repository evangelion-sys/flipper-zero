'use client';

import React from 'react';
import {
  Radio,
  Nfc,
  CreditCard,
  Tv,
  KeyRound,
  Cpu,
  Bluetooth,
  Usb,
  ShieldCheck,
  FolderOpen,
  Settings,
  Info,
  Power,
  Battery,
  BatteryCharging,
  ArrowLeft,
} from 'lucide-react';
import { ZERO_APPLICATIONS, getZeroAppMeta } from '@/core/devices/runtime/applications';
import { ZeroAppId } from '@/core/devices/runtime/types';
import { ZeroRuntimeSlice } from '@/stores/useDeviceRuntimeStore';
import { getDeviceProfile } from '@/core/devices/profiles';
import { PlannedAppIntro } from '@/components/devices/shared/PlannedAppIntro';
import { DeviceSettingsForm } from '@/components/devices/shared/DeviceSettingsForm';
import { VirtualFileManager } from '@/components/filesystem/VirtualFileManager';
import { formatBytes, formatUptime } from '@/components/devices/shared/formatters';
import { cn } from '@/lib/utils';

const ZERO_APP_ICONS: Record<ZeroAppId, React.ComponentType<{ className?: string }>> = {
  subghz: Radio,
  nfc: Nfc,
  rfid: CreditCard,
  infrared: Tv,
  ibutton: KeyRound,
  gpio: Cpu,
  ble: Bluetooth,
  usb: Usb,
  u2f: ShieldCheck,
  'file-browser': FolderOpen,
  settings: Settings,
  about: Info,
};

interface FlipperZeroScreenProps {
  runtime: ZeroRuntimeSlice;
  storageUsedBytes: number;
  onSelectApp: (appId: ZeroAppId) => void;
  onBack: () => void;
  onOpenMenu: () => void;
  onPowerOn: () => void;
  onUpdateSettings: (patch: Partial<ZeroRuntimeSlice['settings']>) => void;
  onResetSettings: () => void;
}

export function FlipperZeroScreen({
  runtime,
  storageUsedBytes,
  onSelectApp,
  onBack,
  onOpenMenu,
  onPowerOn,
  onUpdateSettings,
  onResetSettings,
}: FlipperZeroScreenProps) {
  const profile = getDeviceProfile('flipper-zero');
  const { powerState, screen, menuIndex, activeAppId, settings, status } = runtime;

  const themeClasses =
    settings.displayTheme === 'phosphor-amber'
      ? 'bg-[#261704] text-[#FFB347] border-[#6E440E]'
      : settings.displayTheme === 'phosphor-green'
        ? 'bg-[#071D14] text-[#4ADE80] border-[#14532D]'
        : 'bg-[#0B0D11] text-[#F1F5F9] border-[#334155]';

  const invertHighlight =
    settings.displayTheme === 'phosphor-amber'
      ? 'bg-[#FFB347] text-[#261704]'
      : settings.displayTheme === 'phosphor-green'
        ? 'bg-[#4ADE80] text-[#071D14]'
        : 'bg-[#F1F5F9] text-[#0B0D11]';

  const brightnessStyle: React.CSSProperties = {
    filter: `brightness(${settings.brightness / 100})`,
  };

  if (powerState === 'off') {
    return (
      <div
        data-testid="zero-screen"
        data-power={powerState}
        className="h-[340px] rounded-md border border-[#1E2631] bg-[#050709] text-muted-foreground flex flex-col items-center justify-center p-5 text-center gap-3"
      >
        <Power className="h-6 w-6 text-muted-foreground" />
        <div className="space-y-1">
          <div className="font-mono text-xs font-semibold text-foreground">
            Flipper Zero Powered Off
          </div>
          <p className="text-[11px] text-muted-foreground">
            Press Power On in the controls panel to boot the virtual firmware interface.
          </p>
        </div>
        <button
          type="button"
          onClick={onPowerOn}
          className="rounded border border-border bg-secondary px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
        >
          Power On
        </button>
      </div>
    );
  }

  if (powerState === 'booting' || powerState === 'restarting' || powerState === 'shutting-down') {
    return (
      <div
        data-testid="zero-screen"
        data-power={powerState}
        style={brightnessStyle}
        className={cn(
          'h-[340px] rounded-md border p-5 flex flex-col items-center justify-center text-center gap-3 font-mono',
          themeClasses,
        )}
      >
        <div className="text-sm font-semibold tracking-wider">FLIPPER ZERO · SIM</div>
        <div className="text-xs opacity-85">
          {powerState === 'shutting-down'
            ? 'Flushing virtual state & shutting down...'
            : powerState === 'restarting'
              ? 'Restarting embedded runtime...'
              : 'Booting SimFW 0.102-EDU...'}
        </div>
        <div className="w-40 h-1.5 rounded-full border border-current/40 overflow-hidden">
          <div className="h-full w-2/3 bg-current transition-all duration-300" />
        </div>
      </div>
    );
  }

  const activeApp = activeAppId ? getZeroAppMeta(activeAppId) : null;

  return (
    <div
      data-testid="zero-screen"
      data-power={powerState}
      data-theme={settings.displayTheme}
      style={brightnessStyle}
      className={cn(
        'h-[340px] rounded-md border flex flex-col overflow-hidden transition-[filter] duration-150',
        themeClasses,
      )}
    >
      {/* Monochrome Status Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-current/25 px-3 py-1.5 text-[11px] font-mono shrink-0">
        <span className="font-semibold truncate">{settings.deviceName}</span>
        <div className="flex items-center gap-2.5 shrink-0">
          <span>128×64 UI</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            {status.isCharging ? (
              <BatteryCharging className="h-3.5 w-3.5" />
            ) : (
              <Battery className="h-3.5 w-3.5" />
            )}
            {status.batteryPercent}%
          </span>
        </div>
      </div>

      {/* Screen Content */}
      <div className="flex-1 min-h-0 p-3 overflow-y-auto">
        {screen === 'home-idle' && (
          <div className="h-full flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
                <span>{status.firmwareLabel}</span>
                <span>SIMULATED</span>
              </div>
              <div className="rounded border border-current/30 p-3 space-y-1.5">
                <div className="font-mono text-sm font-semibold">Ready · Handheld Idle</div>
                <p className="text-xs opacity-85 leading-relaxed">
                  Monochrome handheld simulator inspired by Flipper Zero. Navigate with the D-Pad,
                  keyboard arrows, or click directly below.
                </p>
                <div className="pt-1 flex flex-wrap gap-3 font-mono text-[11px] opacity-85">
                  <span>Uptime: {formatUptime(status.uptimeSeconds)}</span>
                  <span>Storage: {formatBytes(storageUsedBytes)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-current/25 pt-2 text-[11px] font-mono">
              <button
                type="button"
                onClick={onOpenMenu}
                className="border border-current/40 px-2.5 py-1 hover:bg-current/15 cursor-pointer"
              >
                Open Menu / Apps
              </button>
              <span className="opacity-80">OK: Menu · Up: Grid</span>
            </div>
          </div>
        )}

        {screen === 'main-menu' && (
          <div className="h-full flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono border-b border-current/20 pb-1">
              <span>MAIN MENU ({menuIndex + 1}/{ZERO_APPLICATIONS.length})</span>
              <button
                type="button"
                onClick={onOpenMenu}
                className="underline cursor-pointer"
              >
                Grid View
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {ZERO_APPLICATIONS.map((app, idx) => {
                const Icon = ZERO_APP_ICONS[app.id];
                const selected = idx === menuIndex;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onSelectApp(app.id)}
                    aria-current={selected ? 'true' : undefined}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-sm text-xs font-mono transition-colors cursor-pointer text-left',
                      selected ? invertHighlight : 'hover:bg-current/10',
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate font-medium">{app.name}</span>
                    </span>
                    <span className="text-[10px] opacity-80 shrink-0">
                      {app.implementedInPhase2 ? 'Active' : 'Intro'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {screen === 'app-launcher' && (
          <div className="h-full flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono border-b border-current/20 pb-1">
              <span>APP LAUNCHER</span>
              <button
                type="button"
                onClick={onOpenMenu}
                className="underline cursor-pointer"
              >
                List View
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
              {ZERO_APPLICATIONS.map((app, idx) => {
                const Icon = ZERO_APP_ICONS[app.id];
                const selected = idx === menuIndex;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onSelectApp(app.id)}
                    className={cn(
                      'flex flex-col items-center justify-center gap-1 rounded-sm border border-current/25 p-2 text-center text-[11px] font-mono transition-colors cursor-pointer',
                      selected ? invertHighlight : 'hover:bg-current/10',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate w-full">{app.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {screen === 'app-view' && activeApp && (
          <div className="h-full">
            {activeApp.id === 'file-browser' && (
              <div className="h-full rounded bg-card text-foreground p-2.5 border border-border overflow-y-auto">
                <VirtualFileManager compact onExit={onBack} />
              </div>
            )}

            {activeApp.id === 'settings' && (
              <div className="h-full rounded bg-card text-foreground p-3 border border-border overflow-y-auto space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="font-mono text-xs font-semibold">Zero Device Settings</span>
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                </div>
                <DeviceSettingsForm
                  device="zero"
                  settings={settings}
                  onUpdate={onUpdateSettings}
                  onReset={onResetSettings}
                  compact
                />
              </div>
            )}

            {activeApp.id === 'about' && (
              <div className="h-full flex flex-col justify-between gap-2 font-mono text-[11px]">
                <div className="space-y-1.5 overflow-y-auto">
                  <div className="flex items-center justify-between border-b border-current/20 pb-1">
                    <span className="font-semibold">ABOUT DEVICE</span>
                    <span>SIMULATED</span>
                  </div>
                  <div>Name: {settings.deviceName}</div>
                  <div>Model: {profile.name} ({profile.codeName})</div>
                  <div>MCU: {profile.hardware.processorSummary}</div>
                  <div>Display: {profile.display.resolution}</div>
                  <div>Firmware: {status.firmwareLabel}</div>
                  <div>Battery: {status.batteryPercent}% ({status.isCharging ? 'Charging' : 'Battery'})</div>
                  <div>Uptime: {formatUptime(status.uptimeSeconds)}</div>
                  <div>Storage: {formatBytes(storageUsedBytes)} used</div>
                </div>
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 self-start border border-current/35 px-2 py-0.5 text-[10px] hover:bg-current/10 cursor-pointer"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Back</span>
                </button>
              </div>
            )}

            {!activeApp.implementedInPhase2 && (
              <PlannedAppIntro app={activeApp} compact onBack={onBack} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
