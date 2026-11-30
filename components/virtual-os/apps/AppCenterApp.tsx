'use client';

import React, { useState } from 'react';
import { Download, RefreshCw, Search, Trash2 } from 'lucide-react';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function AppCenterApp() {
  const revision = useVirtualOSStore((s) => s.revision);
  const installPackage = useVirtualOSStore((s) => s.installPackage);
  const removePackage = useVirtualOSStore((s) => s.removePackage);
  const updatePackageIndex = useVirtualOSStore((s) => s.updatePackageIndex);
  const openApp = useVirtualOSStore((s) => s.openApp);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const packages = kernel.packages.listPackages();
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = packages.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.summary.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium">Synthetic Application Center (apt)</h3>
          <p className="text-[11px] text-slate-400">
            Simulated package registry — installs synthetic lab tools without touching external servers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            updatePackageIndex();
            setNotice('Refreshed synthetic apt package catalog.');
          }}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] hover:bg-slate-700"
        >
          <RefreshCw className="h-3 w-3" />
          apt update
        </button>
      </div>

      <div className="relative">
        <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search virtual packages..."
          aria-label="Search virtual packages"
          className="w-full rounded border border-slate-800 bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-100"
        />
      </div>

      {notice && (
        <div className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
          {notice}
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((pkg) => (
          <div
            key={pkg.name}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#121821] p-3"
          >
            <div className="space-y-0.5 max-w-md">
              <div className="flex items-center gap-2 font-mono">
                <span className="font-medium text-slate-100">{pkg.name}</span>
                <span className="text-[10px] text-slate-400">{pkg.version}</span>
                <span className="text-[10px] text-slate-500">{pkg.sizeKb} KB</span>
              </div>
              <div className="text-[11px] text-slate-400">{pkg.summary}</div>
            </div>

            <div className="flex items-center gap-1.5">
              {pkg.installed && pkg.launchAppId && (
                <button
                  type="button"
                  onClick={() => openApp(pkg.launchAppId!)}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] hover:bg-slate-700"
                >
                  Launch
                </button>
              )}
              {!pkg.installed ? (
                <button
                  type="button"
                  onClick={() => {
                    const res = installPackage(pkg.name);
                    setNotice(res.message);
                  }}
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] text-white hover:bg-emerald-500"
                >
                  <Download className="h-3 w-3" />
                  Install
                </button>
              ) : !pkg.preinstalled ? (
                <button
                  type="button"
                  onClick={() => {
                    const res = removePackage(pkg.name);
                    setNotice(res.message);
                  }}
                  className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              ) : (
                <span className="text-[10px] font-mono text-emerald-400">Core Installed</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
