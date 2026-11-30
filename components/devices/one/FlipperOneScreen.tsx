'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  LayoutGrid,
  FolderOpen,
  TerminalSquare,
  Network,
  Cpu,
  Bluetooth,
  Wifi,
  Puzzle,
  Settings,
  BookOpen,
  Info,
  Power,
  Battery,
  BatteryCharging,
  ArrowLeft,
  Home,
  ShieldAlert,
} from 'lucide-react';
import { ONE_APPLICATIONS, getOneAppMeta } from '@/core/devices/runtime/applications';
import { OneAppId } from '@/core/devices/runtime/types';
import { OneRuntimeSlice } from '@/stores/useDeviceRuntimeStore';
import { getDeviceProfile } from '@/core/devices/profiles';
import { PlannedAppIntro } from '@/components/devices/shared/PlannedAppIntro';
import { DeviceSettingsForm } from '@/components/devices/shared/DeviceSettingsForm';
import { VirtualFileManager } from '@/components/filesystem/VirtualFileManager';
import { formatBytes, formatUptime } from '@/components/devices/shared/formatters';
import { cn } from '@/lib/utils';

const ONE_APP_ICONS: Record<OneAppId, React.ComponentType<{ className?: string }>> = {
  'system-overview': Activity,
  applications: LayoutGrid,
  'file-manager': FolderOpen,
  'terminal-preview': TerminalSquare,
  'network-preview': Network,
  'hardware-overview': Cpu,
  bluetooth: Bluetooth,
  wifi: Wifi,
  'expansion-modules': Puzzle,
  settings: Settings,
  documentation: BookOpen,
  about: Info,
};

interface FlipperOneScreenProps {
  runtime: OneRuntimeSlice;
  storageUsedBytes: number;
  onOpenApp: (appId: OneAppId) => void;
  onOpenLauncher: () => void;
  onOpenDesktop: () => void;
  onBack: () => void;
  onPowerOn: () => void;
  onUpdateSettings: (patch: Partial<OneRuntimeSlice['settings']>) => void;
  onResetSettings: () => void;
}

export function FlipperOneScreen({
  runtime,
  storageUsedBytes,
  onOpenApp,
  onOpenLauncher,
  onOpenDesktop,
  onBack,
  onPowerOn,
  onUpdateSettings,
  onResetSettings,
}: FlipperOneScreenProps) {
  const profile = getDeviceProfile('flipper-one');
  const { powerState, screen, selectedIndex, activeAppId, settings, status } = runtime;

  const themeAccent =
    settings.displayTheme === 'graphite-emerald'
      ? {
          surface: 'bg-[#0B0F14] border-[#1E2936]',
          bar: 'bg-[#0F151D] border-[#1E2936]',
          accentText: 'text-emerald-400',
          selectedTile: 'border-emerald-500/70 bg-emerald-950/25',
        }
      : settings.displayTheme === 'midnight-cyan'
        ? {
            surface: 'bg-[#081018] border-[#1B2C3E]',
            bar: 'bg-[#0C1722] border-[#1B2C3E]',
            accentText: 'text-cyan-400',
            selectedTile: 'border-cyan-400/70 bg-cyan-950/25',
          }
        : {
            surface: 'bg-[#11151C] border-[#2C3646]',
            bar: 'bg-[#171D26] border-[#2C3646]',
            accentText: 'text-slate-200',
            selectedTile: 'border-slate-300/70 bg-slate-800/60',
          };

  const brightnessStyle: React.CSSProperties = {
    filter: `brightness(${settings.brightness / 100})`,
  };

  if (powerState === 'off') {
    return (
      <div
        data-testid="one-screen"
        data-power={powerState}
        className="h-[520px] rounded-lg border border-[#1E2631] bg-[#050709] text-muted-foreground flex flex-col items-center justify-center p-6 text-center gap-4"
      >
        <Power className="h-7 w-7 text-muted-foreground" />
        <div className="space-y-1">
          <div className="font-display text-sm font-semibold text-foreground">
            Flipper One Powered Off
          </div>
          <p className="text-xs text-muted-foreground max-w-sm">
            Press Power On to initialize the simulated portable Linux workstation environment.
          </p>
        </div>
        <button
          type="button"
          onClick={onPowerOn}
          className="rounded-md border border-border bg-secondary px-4 py-2 text-xs font-medium text-foreground hover:bg-accent cursor-pointer"
        >
          Power On
        </button>
      </div>
    );
  }

  if (powerState === 'booting' || powerState === 'restarting' || powerState === 'shutting-down') {
    return (
      <div
        data-testid="one-screen"
        data-power={powerState}
        style={brightnessStyle}
        className={cn(
          'h-[520px] rounded-lg border p-6 flex flex-col items-center justify-center text-center gap-3 font-mono',
          themeAccent.surface,
        )}
      >
        <div className={cn('text-base font-semibold tracking-wider', themeAccent.accentText)}>
          FLIPPER ONE · SIMULATED WORKSTATION
        </div>
        <div className="text-xs text-muted-foreground">
          {powerState === 'shutting-down'
            ? 'Stopping virtual desktop services...'
            : powerState === 'restarting'
              ? 'Restarting SimOS 1.0-EDU...'
              : 'Loading provisional Linux desktop shell...'}
        </div>
        <div className="w-56 h-1.5 rounded-full border border-border overflow-hidden bg-background">
          <div className="h-full w-2/3 bg-primary transition-all duration-300" />
        </div>
      </div>
    );
  }

  const activeApp = activeAppId ? getOneAppMeta(activeAppId) : null;
  const dockApps: OneAppId[] = [
    'system-overview',
    'file-manager',
    'terminal-preview',
    'network-preview',
    'settings',
  ];

  return (
    <div
      data-testid="one-screen"
      data-power={powerState}
      data-theme={settings.displayTheme}
      style={brightnessStyle}
      className={cn(
        'h-[520px] rounded-lg border flex flex-col overflow-hidden transition-[filter] duration-150',
        themeAccent.surface,
      )}
    >
      {/* Top Desktop Status Bar */}
      <div
        className={cn(
          'flex items-center justify-between gap-3 border-b px-4 py-2 text-xs shrink-0',
          themeAccent.bar,
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className={cn('font-mono font-semibold truncate', themeAccent.accentText)}>
            {settings.deviceName}
          </span>
          <span className="text-muted-foreground hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-muted-foreground truncate hidden sm:inline">
            {screen === 'app-window' && activeApp
              ? activeApp.name
              : screen === 'launcher'
                ? 'Applications'
                : 'Workspace Desktop'}
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground shrink-0">
          <span className="hidden md:inline">Net: Isolated</span>
          <span className="tabular-nums">{formatUptime(status.uptimeSeconds)}</span>
          <span className="inline-flex items-center gap-1 text-foreground tabular-nums">
            {status.isCharging ? (
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Battery className="h-3.5 w-3.5" />
            )}
            {status.batteryPercent}%
          </span>
        </div>
      </div>

      {/* Main Virtual Display Viewport */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        {screen === 'desktop' && (
          <div className="h-full flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="rounded-md border border-border bg-card/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-amber-400">
                    Provisional Platform · Simulated Desktop
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground mt-0.5">
                    Portable Computing Workspace
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Simulated Linux-oriented shell with virtual file manager, interface previews,
                    and hardware profile reference.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenLauncher}
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-xs font-medium text-foreground hover:bg-accent cursor-pointer shrink-0"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-primary" />
                  <span>All Applications</span>
                </button>
              </div>

              <div className="grid gap-3 grid-cols-2 sm:grid-cols-3">
                {ONE_APPLICATIONS.slice(0, 6).map((app, idx) => {
                  const Icon = ONE_APP_ICONS[app.id];
                  const selected = idx === selectedIndex;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => onOpenApp(app.id)}
                      className={cn(
                        'rounded-md border p-3.5 text-left transition-colors cursor-pointer space-y-2',
                        selected
                          ? themeAccent.selectedTile
                          : 'border-border bg-card/60 hover:bg-card',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Icon className={cn('h-4 w-4 shrink-0', themeAccent.accentText)} />
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {app.category}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-foreground truncate">{app.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-md border border-border bg-card/60 px-4 py-2.5 text-xs font-mono items-center">
              <div>
                <span className="text-muted-foreground block text-[10px]">OS Label</span>
                <span className="text-foreground truncate block">{status.firmwareLabel}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Virtual Storage</span>
                <span className="text-foreground tabular-nums">
                  {formatBytes(storageUsedBytes)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Environment</span>
                <span className="text-emerald-400">OS &amp; Net Lab Ready</span>
              </div>
              <div className="sm:text-right">
                <Link
                  href="/network-lab"
                  className="inline-flex items-center justify-center rounded bg-emerald-600 px-3 py-1.5 text-[11px] font-sans font-medium text-white hover:bg-emerald-500"
                >
                  Open Virtual OS
                </Link>
              </div>
            </div>
          </div>
        )}

        {screen === 'launcher' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-2.5">
              <div>
                <h3 className="font-display text-sm font-semibold text-foreground">
                  Application Launcher
                </h3>
                <p className="text-xs text-muted-foreground">
                  Select an application panel or return to the workspace desktop.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDesktop}
                className="inline-flex items-center gap-1.5 rounded border border-border bg-secondary px-2.5 py-1.5 text-xs text-foreground hover:bg-accent cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
            </div>

            <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
              {ONE_APPLICATIONS.map((app, idx) => {
                const Icon = ONE_APP_ICONS[app.id];
                const selected = idx === selectedIndex;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => onOpenApp(app.id)}
                    className={cn(
                      'rounded-md border p-3 text-left transition-colors cursor-pointer space-y-2',
                      selected
                        ? themeAccent.selectedTile
                        : 'border-border bg-card/70 hover:bg-card',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className={cn('h-4 w-4', themeAccent.accentText)} />
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {app.implementedInPhase2 ? 'Ready' : 'Intro'}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-foreground truncate">{app.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {screen === 'app-window' && activeApp && (
          <div className="h-full rounded-md border border-border bg-card flex flex-col overflow-hidden">
            {/* Window Title Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/50 px-3.5 py-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-xs font-semibold text-foreground truncate">
                  {activeApp.name}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {activeApp.category}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[11px] text-foreground hover:bg-secondary cursor-pointer"
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDesktop}
                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Home className="h-3 w-3" />
                  <span>Desktop</span>
                </button>
              </div>
            </div>

            {/* Window Body */}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {activeApp.id === 'system-overview' && (
                <div className="p-4 space-y-4 text-xs">
                  <div className="rounded-md border border-border bg-background/60 p-3.5 flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-muted-foreground leading-relaxed">
                      All values below represent simulated educational state. Flipper One silicon
                      and OS specifications remain provisional.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-border bg-background/50 p-3.5 space-y-1">
                      <div className="text-muted-foreground">Simulated Battery</div>
                      <div className="font-mono text-base font-semibold text-foreground tabular-nums">
                        {status.batteryPercent}% · {status.isCharging ? 'Charging' : 'Battery'}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background/50 p-3.5 space-y-1">
                      <div className="text-muted-foreground">Session Uptime</div>
                      <div className="font-mono text-base font-semibold text-foreground tabular-nums">
                        {formatUptime(status.uptimeSeconds)}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background/50 p-3.5 space-y-1">
                      <div className="text-muted-foreground">Virtual Storage Usage</div>
                      <div className="font-mono text-base font-semibold text-foreground tabular-nums">
                        {formatBytes(storageUsedBytes)} / {formatBytes(status.storageCapacityBytes)}
                      </div>
                    </div>
                    <div className="rounded-md border border-border bg-background/50 p-3.5 space-y-1">
                      <div className="text-muted-foreground">Runtime Mode</div>
                      <div className="font-mono text-base font-semibold text-emerald-400">
                        Browser Isolated
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeApp.id === 'file-manager' && (
                <div className="p-4 h-full">
                  <VirtualFileManager />
                </div>
              )}

              {activeApp.id === 'terminal-preview' && (
                <div className="p-4 space-y-4 text-xs">
                  <div className="rounded-md border border-amber-500/40 bg-amber-950/20 p-3.5 text-amber-200 leading-relaxed">
                    Educational Interface Preview Only: Live shell execution is intentionally
                    disabled in Phase 2. Launch the full Flipper One-inspired virtual computing environment for interactive allowlisted shell and network operations.
                  </div>

                  <div className="rounded-md border border-border bg-[#06080B] p-4 font-mono space-y-2 text-xs">
                    <div className="text-emerald-400">
                      flipper@sim-one:~$ <span className="text-foreground">ls /samples</span>
                    </div>
                    <div className="text-muted-foreground">
                      iso14443a_fixture.nfc &nbsp; ook_433_fixture.sub
                    </div>
                    <div className="text-emerald-400 pt-1">
                      flipper@sim-one:~$ <span className="text-foreground">uname -srm</span>
                    </div>
                    <div className="text-muted-foreground">
                      FlipperLab-SimOS 1.0-EDU (Provisional Browser Preview)
                    </div>
                  </div>

                  <Link
                    href="/network-lab"
                    className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    Launch Live Virtual OS &amp; Terminal
                  </Link>
                </div>
              )}

              {activeApp.id === 'network-preview' && (
                <div className="p-4 space-y-4 text-xs">
                  <div className="rounded-md border border-amber-500/40 bg-amber-950/20 p-3.5 text-amber-200 leading-relaxed">
                    Educational Interface Preview Only: Open the interactive Network Studio &amp;
                    Packet Analyzer in /network-lab to configure virtual interfaces, routing, DHCP, DNS, and firewalls.
                  </div>

                  <div className="rounded-md border border-border bg-background/60 divide-y divide-border font-mono">
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-foreground">eth0 (Synthetic Link)</span>
                      <span className="text-emerald-400">10.10.0.10/24 · Ready in Lab</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-foreground">wlan0 (802.11 Education)</span>
                      <span className="text-emerald-400">Isolated · Ready in Lab</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-foreground">usb0 (USB-C Gadget Net)</span>
                      <span className="text-muted-foreground">Virtual · Studio Ready</span>
                    </div>
                  </div>

                  <Link
                    href="/network-lab"
                    className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    Open Network Studio &amp; Packet Analyzer
                  </Link>
                </div>
              )}

              {activeApp.id === 'hardware-overview' && (
                <div className="p-4 space-y-3 text-xs">
                  <div className="rounded-md border border-border bg-background/50 divide-y divide-border">
                    {[
                      ['Processor / SoC', profile.hardware.processorSummary],
                      ['Architecture', profile.hardware.architectureSummary],
                      ['Display', `${profile.display.type} (${profile.display.resolution})`],
                      ['Memory', profile.hardware.memorySummary],
                      ['Expansion', profile.expansion.interfaces.join(', ')],
                      ['Environment', profile.operatingEnvironment.environmentName],
                    ].map(([k, v]) => (
                      <div key={k} className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="text-muted-foreground">{k}</span>
                        <span className="font-mono text-foreground">{v}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {profile.hardware.referenceDisclosure}
                  </p>
                </div>
              )}

              {activeApp.id === 'settings' && (
                <div className="p-4">
                  <DeviceSettingsForm
                    device="one"
                    settings={settings}
                    onUpdate={onUpdateSettings}
                    onReset={onResetSettings}
                  />
                </div>
              )}

              {activeApp.id === 'documentation' && (
                <div className="p-4 space-y-3 text-xs leading-relaxed">
                  <h4 className="font-display text-sm font-semibold text-foreground">
                    Flipper One Phase 2 Guide
                  </h4>
                  <p className="text-muted-foreground">
                    Use the top status bar, bottom dock, application launcher, or keyboard shortcuts
                    (Arrow keys to move focus, Enter to open, Escape/Backspace to go back) to
                    explore the simulated workstation.
                  </p>
                  <p className="text-muted-foreground">
                    The File Manager persists synthetic folders and text files locally in your
                    browser. Settings changes update the display brightness, theme, sound, and
                    device name immediately.
                  </p>
                </div>
              )}

              {activeApp.id === 'about' && (
                <div className="p-4 space-y-3 text-xs">
                  <div className="rounded-md border border-border bg-background/50 divide-y divide-border font-mono">
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-muted-foreground">Device Name</span>
                      <span className="text-foreground">{settings.deviceName}</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-muted-foreground">Profile Code</span>
                      <span className="text-foreground">{profile.codeName}</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-muted-foreground">OS Label</span>
                      <span className="text-foreground">{status.firmwareLabel}</span>
                    </div>
                    <div className="px-3.5 py-2.5 flex justify-between">
                      <span className="text-muted-foreground">Hardware Certainty</span>
                      <span className="text-amber-400">Provisional Model</span>
                    </div>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {profile.operatingEnvironment.notes}
                  </p>
                </div>
              )}

              {!activeApp.implementedInPhase2 && (
                <PlannedAppIntro app={activeApp} onBack={onBack} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Desktop Dock */}
      <div
        className={cn(
          'flex items-center justify-between gap-2 border-t px-3 py-2 shrink-0 overflow-x-auto',
          themeAccent.bar,
        )}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenDesktop}
            className={cn(
              'inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              screen === 'desktop'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Home className="h-3.5 w-3.5" />
            <span>Desktop</span>
          </button>

          <button
            type="button"
            onClick={onOpenLauncher}
            className={cn(
              'inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              screen === 'launcher'
                ? 'bg-secondary text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Apps</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {dockApps.map((appId) => {
            const meta = getOneAppMeta(appId);
            const Icon = ONE_APP_ICONS[appId];
            const isOpen = screen === 'app-window' && activeAppId === appId;
            return (
              <button
                key={appId}
                type="button"
                onClick={() => onOpenApp(appId)}
                title={meta.name}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap',
                  isOpen
                    ? 'bg-secondary text-foreground border border-primary/50'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent',
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
