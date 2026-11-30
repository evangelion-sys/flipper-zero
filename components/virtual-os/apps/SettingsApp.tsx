'use client';

import React, { useState } from 'react';
import type { VirtualWallpaper } from '@/core/virtual-os/core/types';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function SettingsApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const updateSettings = useVirtualOSStore((s) => s.updateSettings);
  const setActiveUser = useVirtualOSStore((s) => s.setActiveUser);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const settings = kernel.getSettings();
  const activeUser = kernel.getActiveUser();

  const [hostnameDraft, setHostnameDraft] = useState(settings.hostname);

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      <div>
        <h3 className="text-sm font-medium">Flipper One Desktop Settings</h3>
        <p className="text-[11px] text-slate-400">
          Preferences persist locally under browser storage without touching host OS settings.
        </p>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-800 bg-[#121821] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-slate-300 font-medium" htmlFor="os-hostname-input">
            Virtual Hostname
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="os-hostname-input"
              type="text"
              value={hostnameDraft}
              onChange={(e) => setHostnameDraft(e.target.value)}
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px]"
            />
            <button
              type="button"
              onClick={() => updateSettings({ hostname: hostnameDraft.trim() || 'flipper-one-sim' })}
              className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] text-white hover:bg-emerald-500"
            >
              Apply
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
          <span className="text-slate-300 font-medium">Wallpaper Pattern</span>
          <div className="flex gap-1.5">
            {(['obsidian-grid', 'grid-matrix', 'topology-mesh'] as VirtualWallpaper[]).map((wp) => (
              <button
                key={wp}
                type="button"
                onClick={() => updateSettings({ wallpaper: wp })}
                className={`rounded px-2 py-1 text-[11px] ${
                  settings.wallpaper === wp
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {wp}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
          <label className="text-slate-300 font-medium" htmlFor="os-brightness-range">
            Display Brightness ({settings.brightness}%)
          </label>
          <input
            id="os-brightness-range"
            type="range"
            min={60}
            max={120}
            value={settings.brightness}
            onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5">
          <span className="text-slate-300 font-medium">Active Shell/OS User</span>
          <div className="flex gap-1.5">
            {(['user', 'root'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setActiveUser(u)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] ${
                  activeUser === u
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
