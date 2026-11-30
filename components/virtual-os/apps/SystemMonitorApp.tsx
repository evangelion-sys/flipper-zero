'use client';

import React from 'react';
import { Activity, Cpu, HardDrive, RefreshCw } from 'lucide-react';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

function buildSparklinePoints(values: number[], maxVal: number, width = 260, height = 64): string {
  if (values.length === 0) return `0,${height} ${width},${height}`;
  if (values.length === 1) {
    const y = height - Math.min(1, values[0] / maxVal) * (height - 8) - 4;
    return `0,${y} ${width},${y}`;
  }
  return values
    .map((val, idx) => {
      const x = (idx / (values.length - 1)) * width;
      const y = height - Math.min(1, val / maxVal) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function SystemMonitorApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const sampleTelemetry = useVirtualOSStore((s) => s.sampleTelemetry);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const history = kernel.monitor.getHistory();
  const latest = history[history.length - 1] ?? null;

  const cpuPoints = buildSparklinePoints(
    history.map((h) => h.cpuPercent),
    100,
  );
  const memPoints = buildSparklinePoints(
    history.map((h) => h.memoryUsedMb),
    latest?.memoryTotalMb ?? 2048,
  );

  const storagePct = latest
    ? Math.min(100, Math.round((latest.storageUsedBytes / latest.storageTotalBytes) * 100))
    : 4;

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium">Virtual System Resource Telemetry</h3>
          <p className="text-[11px] text-slate-400">
            Simulated CPU, memory, and virtual storage quota instrumentation.
          </p>
        </div>
        <button
          type="button"
          onClick={sampleTelemetry}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] hover:bg-slate-700"
        >
          <RefreshCw className="h-3 w-3" />
          Sample Now
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              Virtual CPU Load
            </span>
            <span className="font-mono text-emerald-400 tabular-nums">
              {latest?.cpuPercent.toFixed(1) ?? '0.0'}%
            </span>
          </div>
          <svg viewBox="0 0 260 64" className="w-full h-16 rounded bg-[#080B0F] p-1">
            <polyline
              fill="none"
              stroke="#10B981"
              strokeWidth="2"
              points={cpuPoints}
            />
          </svg>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
              <Activity className="h-3.5 w-3.5 text-sky-400" />
              Simulated Memory
            </span>
            <span className="font-mono text-sky-400 tabular-nums">
              {latest?.memoryUsedMb ?? 0} / {latest?.memoryTotalMb ?? 2048} MB
            </span>
          </div>
          <svg viewBox="0 0 260 64" className="w-full h-16 rounded bg-[#080B0F] p-1">
            <polyline
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              points={memPoints}
            />
          </svg>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
            <HardDrive className="h-3.5 w-3.5 text-amber-400" />
            Virtual Filesystem Quota (POSIX + /mnt/flipper-vfs)
          </span>
          <span className="font-mono text-slate-300 tabular-nums">
            {latest?.storageUsedBytes ?? 0} B used ({storagePct}% quota)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
          <div
            className="h-full bg-amber-400 transition-all"
            style={{ width: `${Math.max(2, storagePct)}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono">
        <div className="rounded border border-slate-800 bg-[#121821] p-2.5">
          <div className="text-[10px] text-slate-400">Processes</div>
          <div className="text-base text-slate-100 tabular-nums">{latest?.processCount ?? 0}</div>
        </div>
        <div className="rounded border border-slate-800 bg-[#121821] p-2.5">
          <div className="text-[10px] text-slate-400">Active Services</div>
          <div className="text-base text-emerald-400 tabular-nums">{latest?.activeServiceCount ?? 0}</div>
        </div>
        <div className="rounded border border-slate-800 bg-[#121821] p-2.5">
          <div className="text-[10px] text-slate-400">Synthetic Packets</div>
          <div className="text-base text-sky-400 tabular-nums">{latest?.packetCount ?? 0}</div>
        </div>
      </div>
    </div>
  );
}
