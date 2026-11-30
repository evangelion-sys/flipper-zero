'use client';

import React from 'react';
import Link from 'next/link';
import { Cpu, HardDrive, Layers, Monitor } from 'lucide-react';
import { FLIPPER_ONE_PROFILE } from '@/core/devices/profiles/flipperOne';

export function HardwareOverviewApp() {
  const specRows = [
    { label: 'Processor', value: FLIPPER_ONE_PROFILE.hardware.processorSummary },
    { label: 'Architecture', value: FLIPPER_ONE_PROFILE.hardware.architectureSummary },
    { label: 'Memory', value: FLIPPER_ONE_PROFILE.hardware.memorySummary },
    { label: 'Storage', value: FLIPPER_ONE_PROFILE.hardware.storageSummary },
    { label: 'Connectivity', value: FLIPPER_ONE_PROFILE.hardware.connectivitySummary },
    { label: 'Expansion', value: FLIPPER_ONE_PROFILE.expansion.interfaces.join(', ') },
  ];

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-sm font-medium">{FLIPPER_ONE_PROFILE.name} · Hardware Architecture</h3>
          <p className="text-[11px] text-amber-300">
            Certainty: Provisional concept specs — not finalized manufacturer schematics.
          </p>
        </div>
        <Link
          href="/hardware-studio"
          className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-slate-700"
        >
          Inspect 3D Model
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg border border-slate-800 bg-[#121821] p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Cpu className="h-3.5 w-3.5 text-emerald-400" />
            <span>Compute & OS Model</span>
          </div>
          <div className="text-slate-400">{FLIPPER_ONE_PROFILE.hardware.referenceDisclosure}</div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#121821] p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Monitor className="h-3.5 w-3.5 text-sky-400" />
            <span>Virtual Display Peripheral</span>
          </div>
          <div className="text-slate-400">
            {FLIPPER_ONE_PROFILE.display.resolution} · {FLIPPER_ONE_PROFILE.display.type}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#121821] p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            <span>M.2 Expansion Concept</span>
          </div>
          <div className="text-slate-400">
            {FLIPPER_ONE_PROFILE.expansion.notes}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#121821] p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
            <span>Storage Bridge</span>
          </div>
          <div className="text-slate-400">
            Phase 2 Virtual Filesystem mounted seamlessly inside Linux tree at /mnt/flipper-vfs.
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-2">
        <div className="font-medium text-slate-200">Provisional Platform Specifications</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {specRows.map((spec) => (
            <div key={spec.label} className="flex justify-between gap-2 border-b border-slate-800/70 pb-1">
              <span className="text-slate-400">{spec.label}</span>
              <span className="font-mono text-slate-200 text-right">{spec.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
