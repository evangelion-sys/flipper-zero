'use client';

import React, { useState } from 'react';
import {
  Activity,
  AppWindow,
  Bell,
  Bluetooth,
  BookOpen,
  Cpu,
  FolderOpen,
  Grid,
  Info,
  ListChecks,
  Network,
  Settings,
  Terminal,
  Wifi,
} from 'lucide-react';
import type { VirtualOSAppId } from '@/core/virtual-os/core/types';
import { VIRTUAL_OS_APPS, getVirtualOSAppDefinition } from '@/core/virtual-os/applications/PackageRegistry';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';
import { DesktopWindow } from '@/components/virtual-os/desktop/DesktopWindow';
import { VirtualAppRenderer } from '@/components/virtual-os/apps/VirtualAppRenderer';

function AppIcon({ appId, className = 'h-4 w-4' }: { appId: VirtualOSAppId; className?: string }) {
  switch (appId) {
    case 'terminal':
      return <Terminal className={className} />;
    case 'file-manager':
      return <FolderOpen className={className} />;
    case 'system-monitor':
      return <Activity className={className} />;
    case 'network-manager':
      return <Network className={className} />;
    case 'settings':
      return <Settings className={className} />;
    case 'app-center':
      return <AppWindow className={className} />;
    case 'documentation':
      return <BookOpen className={className} />;
    case 'hardware-overview':
      return <Cpu className={className} />;
    case 'bluetooth-manager':
      return <Bluetooth className={className} />;
    case 'wifi-lab':
      return <Wifi className={className} />;
    case 'process-manager':
      return <ListChecks className={className} />;
    case 'system-info':
      return <Info className={className} />;
  }
}

const DESKTOP_SHORTCUTS: readonly VirtualOSAppId[] = [
  'terminal',
  'file-manager',
  'network-manager',
  'system-monitor',
  'process-manager',
  'wifi-lab',
  'bluetooth-manager',
  'settings',
];

export function DesktopShell({
  bleState,
  onTriggerBle,
  onOpenNetworkStudio,
}: {
  bleState: BleLabState | null;
  onTriggerBle: (
    action: string,
    payload?: Record<string, unknown>,
    historySummary?: string,
  ) => Promise<void>;
  onOpenNetworkStudio: () => void;
}) {
  const revision = useVirtualOSStore((s) => s.revision);
  const launcherOpen = useVirtualOSStore((s) => s.launcherOpen);
  const notificationsOpen = useVirtualOSStore((s) => s.notificationsOpen);
  const mobileActiveAppId = useVirtualOSStore((s) => s.mobileActiveAppId);
  const setLauncherOpen = useVirtualOSStore((s) => s.setLauncherOpen);
  const setNotificationsOpen = useVirtualOSStore((s) => s.setNotificationsOpen);
  const setMobileActiveAppId = useVirtualOSStore((s) => s.setMobileActiveAppId);
  const openApp = useVirtualOSStore((s) => s.openApp);
  const closeWindow = useVirtualOSStore((s) => s.closeWindow);
  const focusWindow = useVirtualOSStore((s) => s.focusWindow);
  const minimizeWindow = useVirtualOSStore((s) => s.minimizeWindow);
  const toggleMaximizeWindow = useVirtualOSStore((s) => s.toggleMaximizeWindow);
  const restoreOrToggleWindow = useVirtualOSStore((s) => s.restoreOrToggleWindow);
  const moveWindow = useVirtualOSStore((s) => s.moveWindow);
  const resizeWindow = useVirtualOSStore((s) => s.resizeWindow);
  const markNotificationsRead = useVirtualOSStore((s) => s.markNotificationsRead);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const wm = kernel.getWindowManagerState();
  const settings = kernel.getSettings();
  const activeUser = kernel.getActiveUser();
  const notifications = kernel.listNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;
  const latestTelemetry = kernel.monitor.getLatest();
  const activeServices = kernel.services.listServices().filter((s) => s.status === 'active').length;

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const handleLaunch = (appId: VirtualOSAppId) => {
    const res = openApp(appId);
    setLaunchError(res.ok ? null : res.error ?? 'Unable to open app.');
    setContextMenu(null);
  };

  const wallpaperClass =
    settings.wallpaper === 'grid-matrix'
      ? 'bg-[#0B0F14] bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px]'
      : settings.wallpaper === 'topology-mesh'
        ? 'bg-[#091017] bg-[linear-gradient(to_right,#132230_1px,transparent_1px),linear-gradient(to_bottom,#132230_1px,transparent_1px)] [background-size:32px_32px]'
        : 'bg-[#0B0F14]';

  const baseTimeMs = latestTelemetry?.timestampMs ?? kernel.getBootTimeMs();
  const virtualNow = new Date(baseTimeMs + settings.clockOffsetMinutes * 60_000);
  const formattedClock = virtualNow.toISOString().slice(11, 16) + ' SIM';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#080B0F] text-slate-100 shadow-xl">
      {/* Top Desktop OS Status Panel */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#10161E] px-3 py-2 text-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLauncherOpen(!launcherOpen)}
            aria-label="Toggle Application Launcher"
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition ${
              launcherOpen
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span>Applications</span>
          </button>
          <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400">
            <span className="font-mono text-emerald-400">
              {activeUser}@{settings.hostname}
            </span>
            <span>·</span>
            <span>Flipper One-inspired virtual computing environment</span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-300 tabular-nums">
          <span className="hidden md:inline text-slate-400">
            CPU {latestTelemetry?.cpuPercent.toFixed(1) ?? '0.0'}% · Services {activeServices}/7
          </span>
          <span className="font-mono text-slate-200">{formattedClock}</span>
          <button
            type="button"
            onClick={() => {
              const next = !notificationsOpen;
              setNotificationsOpen(next);
              if (next) markNotificationsRead();
            }}
            aria-label="Toggle system notifications"
            className="relative rounded border border-slate-700 bg-slate-900 px-2 py-1 hover:bg-slate-800"
          >
            <Bell className="h-3.5 w-3.5 inline" />
            {unreadCount > 0 && (
              <span className="ml-1 font-mono text-emerald-400">{unreadCount}</span>
            )}
          </button>
        </div>

        {/* Notifications Popover */}
        {notificationsOpen && (
          <div className="absolute right-3 top-11 z-50 w-80 max-w-[90vw] rounded-lg border border-slate-700 bg-[#111720] p-3 shadow-2xl space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-200">
              <span>System Notifications</span>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="text-[11px] text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="max-h-56 overflow-y-auto space-y-1.5">
              {notifications.slice(0, 8).map((n) => (
                <div key={n.id} className="rounded border border-slate-800 bg-[#0B0F14] p-2">
                  <div className="font-medium text-[11px] text-emerald-300">{n.title}</div>
                  <div className="text-[11px] text-slate-300">{n.detail}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {launchError && (
        <div className="border-b border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-200">
          {launchError}
        </div>
      )}

      {/* Application Launcher Drawer */}
      {launcherOpen && (
        <div className="border-b border-slate-800 bg-[#0E141B] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">
              All Virtual Applications ({VIRTUAL_OS_APPS.length})
            </span>
            <button
              type="button"
              onClick={() => setLauncherOpen(false)}
              className="text-[11px] text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {VIRTUAL_OS_APPS.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => handleLaunch(app.id)}
                className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-[#121922] p-2.5 text-left hover:border-emerald-500/50 hover:bg-slate-800/70"
              >
                <span className="rounded bg-emerald-500/10 p-1.5 text-emerald-400 shrink-0">
                  <AppIcon appId={app.id} className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium text-slate-100">
                    {app.name}
                  </span>
                  <span className="block truncate text-[10px] text-slate-400">
                    {app.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Desktop Multi-Window Viewport (lg+) */}
      <div
        className={`hidden lg:block relative h-[600px] w-full overflow-hidden ${wallpaperClass}`}
        style={{ filter: `brightness(${settings.brightness}%)` }}
        onContextMenu={(e) => {
          if ((e.target as HTMLElement).closest('[role="dialog"]')) return;
          e.preventDefault();
          const rect = e.currentTarget.getBoundingClientRect();
          setContextMenu({
            x: Math.min(rect.width - 190, e.clientX - rect.left),
            y: Math.min(rect.height - 140, e.clientY - rect.top),
          });
        }}
        onClick={() => {
          if (contextMenu) setContextMenu(null);
        }}
      >
        {/* Desktop Icons Grid */}
        <div className="p-4 grid grid-cols-1 gap-3 w-28">
          {DESKTOP_SHORTCUTS.map((appId) => {
            const def = getVirtualOSAppDefinition(appId);
            return (
              <button
                key={appId}
                type="button"
                onClick={() => handleLaunch(appId)}
                className="group flex flex-col items-center gap-1 rounded-lg p-2 text-center hover:bg-white/5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/80 bg-[#121923] text-emerald-400 group-hover:border-emerald-500/60">
                  <AppIcon appId={appId} className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-medium text-slate-200 leading-tight">
                  {def.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Empty hint when no windows open */}
        {wm.windows.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="rounded-xl border border-slate-800/80 bg-[#0D131A]/90 px-6 py-4 text-center max-w-md">
              <div className="text-sm font-medium text-slate-200">
                Flipper One Desktop Ready
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Click any desktop icon, open the Applications menu, or right-click the desktop to launch Virtual Terminal, File Manager, or Network tools.
              </p>
            </div>
          </div>
        )}

        {/* Active Stacked Windows */}
        {wm.windows.map((win) => (
          <DesktopWindow
            key={win.windowId}
            win={win}
            isFocused={wm.activeWindowId === win.windowId}
            onFocus={() => focusWindow(win.windowId)}
            onMinimize={() => minimizeWindow(win.windowId)}
            onToggleMaximize={() => toggleMaximizeWindow(win.windowId)}
            onClose={() => closeWindow(win.windowId)}
            onMove={(x, y) => moveWindow(win.windowId, x, y)}
            onResize={(w, h) => resizeWindow(win.windowId, w, h)}
          >
            <VirtualAppRenderer
              appId={win.appId}
              bleState={bleState}
              onTriggerBle={onTriggerBle}
              onOpenNetworkStudio={onOpenNetworkStudio}
            />
          </DesktopWindow>
        ))}

        {/* Right-Click Context Menu */}
        {contextMenu && (
          <div
            style={{ left: contextMenu.x, top: contextMenu.y }}
            className="absolute z-50 w-48 rounded-lg border border-slate-700 bg-[#111720] py-1 shadow-2xl text-xs"
          >
            <button
              type="button"
              onClick={() => handleLaunch('terminal')}
              className="block w-full px-3 py-1.5 text-left text-slate-200 hover:bg-emerald-600/20"
            >
              Open Virtual Terminal
            </button>
            <button
              type="button"
              onClick={() => handleLaunch('file-manager')}
              className="block w-full px-3 py-1.5 text-left text-slate-200 hover:bg-emerald-600/20"
            >
              Open File Manager
            </button>
            <button
              type="button"
              onClick={() => handleLaunch('network-manager')}
              className="block w-full px-3 py-1.5 text-left text-slate-200 hover:bg-emerald-600/20"
            >
              Open Network Manager
            </button>
            <button
              type="button"
              onClick={() => handleLaunch('settings')}
              className="block w-full px-3 py-1.5 text-left text-slate-200 hover:bg-emerald-600/20"
            >
              Desktop Settings
            </button>
          </div>
        )}
      </div>

      {/* Responsive Mobile/Tablet Single-Pane OS Switcher (< lg) */}
      <div className="lg:hidden flex flex-col bg-[#0B0F14]">
        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800 bg-[#10161E] px-2.5 py-2">
          {VIRTUAL_OS_APPS.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                setMobileActiveAppId(app.id);
                handleLaunch(app.id);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium ${
                mobileActiveAppId === app.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-slate-300'
              }`}
            >
              <AppIcon appId={app.id} className="h-3.5 w-3.5" />
              <span>{app.shortName}</span>
            </button>
          ))}
        </div>
        <div className="h-[520px] w-full overflow-hidden">
          <VirtualAppRenderer
            appId={mobileActiveAppId}
            bleState={bleState}
            onTriggerBle={onTriggerBle}
            onOpenNetworkStudio={onOpenNetworkStudio}
          />
        </div>
      </div>

      {/* Bottom Desktop Taskbar / Dock (lg+) */}
      <div className="hidden lg:flex items-center justify-between gap-2 border-t border-slate-800 bg-[#0F151D] px-3 py-1.5 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {wm.windows.length === 0 ? (
            <span className="text-[11px] text-slate-500">
              No active desktop windows — click an app icon to launch.
            </span>
          ) : (
            wm.windows.map((win) => {
              const isActive = wm.activeWindowId === win.windowId && !win.minimized;
              return (
                <button
                  key={win.windowId}
                  type="button"
                  onClick={() => restoreOrToggleWindow(win.windowId)}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] transition ${
                    isActive
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <AppIcon appId={win.appId} className="h-3.5 w-3.5" />
                  <span>{win.title}</span>
                  {win.minimized && <span className="text-[10px] text-slate-500">(min)</span>}
                </button>
              );
            })
          )}
        </div>
        <div className="shrink-0 text-[11px] text-slate-500 font-mono">
          {wm.windows.length} window(s)
        </div>
      </div>
    </div>
  );
}
