'use client';

import React from 'react';
import { Info, ShieldCheck } from 'lucide-react';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function SystemInfoApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const kernel = getSharedVirtualOSKernel();
  const settings = kernel.getSettings();
  const activeServices = kernel.services.listServices().filter((s) => s.status === 'active').length;
  const totalServices = kernel.services.listServices().length;
  const latestSample = kernel.monitor.getLatest();
  const uptimeSec = Math.max(
    0,
    Math.floor(((latestSample?.timestampMs ?? kernel.getBootTimeMs()) - kernel.getBootTimeMs()) / 1000),
  );
  void revision;

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      <div className="flex items-start gap-3 border-b border-slate-800 pb-3">
        <Info className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-medium">
            Flipper One-Inspired Virtual Computing Environment
          </h3>
          <p className="text-[11px] text-slate-400">
            Independent educational simulation of a Linux-inspired handheld security & networking workstation.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#121821] divide-y divide-slate-800">
        {[
          { label: 'OS Distribution', value: 'FlipperLab-SimOS 1.0-EDU' },
          { label: 'Virtual Kernel', value: '6.1.0-edu-virtual (Browser Isolated)' },
          { label: 'Hostname', value: settings.hostname },
          { label: 'Active User', value: kernel.getActiveUser() },
          { label: 'Virtual Uptime', value: `${uptimeSec}s` },
          { label: 'Active Services', value: `${activeServices} / ${totalServices} running` },
          { label: 'VFS Bridge Mount', value: '/mnt/flipper-vfs (Phase 2 Synced)' },
          { label: 'Architecture Model', value: 'Provisional ARM64 Educational Profile' },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between px-3 py-2">
            <span className="text-slate-400">{row.label}</span>
            <span className="font-mono text-slate-100 tabular-nums">{row.value}</span>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-[11px] text-emerald-200">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
        <span>
          This is a simulated educational OS running inside the browser — not a physical Flipper One OS install and never executes host system commands.
        </span>
      </div>
    </div>
  );
}
