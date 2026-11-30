'use client';

import React from 'react';
import Link from 'next/link';
import {
  Bluetooth,
  BookOpen,
  Monitor,
  Network,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { useVirtualOSSession } from '@/hooks/useVirtualOSSession';
import { useVirtualOSStore, type VirtualOSWorkspaceTab } from '@/stores/useVirtualOSStore';
import { DesktopShell } from '@/components/virtual-os/desktop/DesktopShell';
import { NetworkStudioView } from '@/components/virtual-os/network/NetworkStudioView';
import { WifiLabPanel } from '@/components/virtual-os/wireless/WifiLabPanel';
import { BluetoothManagerApp } from '@/components/virtual-os/apps/BluetoothManagerApp';
import { VirtualOSAcademyPanel } from '@/components/virtual-os/academy/VirtualOSAcademyPanel';

const WORKSPACE_TABS: ReadonlyArray<{
  id: VirtualOSWorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'desktop', label: 'Flipper One Desktop', icon: Monitor },
  { id: 'network-studio', label: 'Network Studio & Packets', icon: Network },
  { id: 'wireless', label: 'Wireless (Wi-Fi + BLE)', icon: Wifi },
  { id: 'academy', label: 'Linux & Network Academy', icon: BookOpen },
];

export function VirtualOSWorkspace() {
  const workspaceTab = useVirtualOSStore((s) => s.workspaceTab);
  const setWorkspaceTab = useVirtualOSStore((s) => s.setWorkspaceTab);
  const {
    osSessionSnapshot,
    bleState,
    lastError,
    triggerBleAction,
    handleEngineControl,
  } = useVirtualOSSession();

  const lifecycleState = osSessionSnapshot?.lifecycleState ?? 'idle';

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-800 bg-[#0D1218] p-4 sm:p-5 text-slate-100">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-400 font-mono">
              <span>Flipper One-Inspired Virtual Computing Environment</span>
              <span className="text-slate-600">·</span>
              <span>Browser-Isolated Simulation</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
              Virtual Linux Desktop & Network Laboratory
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-3xl">
              Explore a Linux-inspired desktop environment, allowlisted terminal shell, Phase 2 /mnt/flipper-vfs storage bridge, synthetic IPv4/DHCP/DNS/Firewall topology studio, packet analyzer, and 802.11 + BLE labs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-slate-400 mr-1">
              Engine: <span className="text-emerald-400">{lifecycleState}</span>
            </span>
            {lifecycleState === 'running' ? (
              <button
                type="button"
                onClick={() => void handleEngineControl('pause')}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
              >
                <Pause className="h-3.5 w-3.5" />
                Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  void handleEngineControl(lifecycleState === 'paused' ? 'resume' : 'start')
                }
                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1.5 text-xs text-white hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5" />
                {lifecycleState === 'paused' ? 'Resume' : 'Start'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleEngineControl('reset')}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Lab
            </button>
            <Link
              href="/devices/one"
              className="rounded border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              Flipper One Device
            </Link>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>
              Controlled simulator notice: Provisional Flipper One specs modeled for education only; zero host OS execution or live radio traffic.
            </span>
          </div>
          {lastError && <span className="text-amber-300">{lastError.message}</span>}
        </div>
      </div>

      {/* Workspace Navigation Switcher */}
      <div className="flex flex-wrap gap-2">
        {WORKSPACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = workspaceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setWorkspaceTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? 'border-emerald-500/70 bg-emerald-600 text-white'
                  : 'border-slate-800 bg-[#0D1218] text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Workspace View */}
      {workspaceTab === 'desktop' && (
        <DesktopShell
          bleState={bleState}
          onTriggerBle={triggerBleAction}
          onOpenNetworkStudio={() => setWorkspaceTab('network-studio')}
        />
      )}

      {workspaceTab === 'network-studio' && <NetworkStudioView />}

      {workspaceTab === 'wireless' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0D1218] p-4 space-y-3">
            <h2 className="text-sm font-medium text-slate-100 flex items-center gap-2">
              <Wifi className="h-4 w-4 text-emerald-400" />
              <span>Wi-Fi Education Laboratory (Synthetic 802.11)</span>
            </h2>
            <WifiLabPanel />
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D1218] overflow-hidden">
            <div className="border-b border-slate-800 bg-[#121821] px-4 py-2.5 flex items-center gap-2 text-xs font-medium text-slate-200">
              <Bluetooth className="h-4 w-4 text-sky-400" />
              <span>Bluetooth Dual-Mode / BLE Integration (Reusing Phase 5 BleLabModule)</span>
            </div>
            <div className="min-h-[340px]">
              <BluetoothManagerApp bleState={bleState} onTriggerBle={triggerBleAction} />
            </div>
          </div>
        </div>
      )}

      {workspaceTab === 'academy' && <VirtualOSAcademyPanel />}
    </div>
  );
}
