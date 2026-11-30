'use client';

import React, { useState } from 'react';
import { Globe, Network, RefreshCw } from 'lucide-react';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function NetworkManagerApp({
  onOpenNetworkStudio,
}: {
  onOpenNetworkStudio?: () => void;
}) {
  const revision = useVirtualOSStore((s) => s.revision);
  const configureNetworkInterface = useVirtualOSStore((s) => s.configureNetworkInterface);
  const requestDhcpLease = useVirtualOSStore((s) => s.requestDhcpLease);
  const resolveDnsQuery = useVirtualOSStore((s) => s.resolveDnsQuery);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const flipperNode = kernel.network.getNode('node-flipper-one') ?? kernel.network.listNodes()[0];
  const networkingUp = kernel.services.isServiceActive('networking');

  const [dnsQueryHost, setDnsQueryHost] = useState('fileserver.lab.local');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!flipperNode) {
    return (
      <div className="p-4 text-xs text-slate-400">
        No local host node present in the active Network Studio topology.
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium">Virtual Network Interfaces ({flipperNode.label})</h3>
          <p className="text-[11px] text-slate-400">
            Service networking: {networkingUp ? 'active' : 'inactive'} · Browser-isolated synthetic links
          </p>
        </div>
        {onOpenNetworkStudio && (
          <button
            type="button"
            onClick={onOpenNetworkStudio}
            className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
          >
            <Network className="h-3.5 w-3.5" />
            Open Full Topology Studio
          </button>
        )}
      </div>

      {statusMessage && (
        <div className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-emerald-300">
          {statusMessage}
        </div>
      )}

      <div className="space-y-2">
        {flipperNode.interfaces.map((iface) => (
          <div
            key={iface.name}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#121821] p-3"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 font-mono font-medium">
                <span>{iface.name}</span>
                <span className="text-[10px] text-slate-400">({iface.kind})</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    iface.up
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {iface.up ? 'UP' : 'DOWN'}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-300">
                IPv4: {iface.ipAddress}/{iface.prefixLength}
                {iface.gateway ? ` · GW ${iface.gateway}` : ''} · MAC {iface.mac}
              </div>
            </div>

            {iface.kind !== 'loopback' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const res = requestDhcpLease(flipperNode.id, iface.name);
                    setStatusMessage(
                      res.ok
                        ? `DHCP lease assigned on ${iface.name}: ${res.assignedIp}`
                        : res.error ?? 'DHCP failed',
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] hover:bg-slate-700"
                >
                  <RefreshCw className="h-3 w-3" />
                  DHCP Lease
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = configureNetworkInterface(flipperNode.id, iface.name, {
                      up: !iface.up,
                    });
                    setStatusMessage(
                      res.ok
                        ? `${iface.name} is now ${!iface.up ? 'UP' : 'DOWN'}`
                        : res.error ?? 'Error',
                    );
                  }}
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] hover:bg-slate-800"
                >
                  Toggle Link
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-2">
        <div className="flex items-center gap-1.5 font-medium text-slate-200">
          <Globe className="h-3.5 w-3.5 text-sky-400" />
          <span>Quick Virtual DNS Lookup</span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={dnsQueryHost}
            onChange={(e) => setDnsQueryHost(e.target.value)}
            aria-label="DNS hostname query"
            className="flex-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px]"
          />
          <button
            type="button"
            onClick={() => {
              const res = resolveDnsQuery(dnsQueryHost, 'A');
              setStatusMessage(
                res.ok
                  ? `DNS A ${dnsQueryHost} -> ${res.value}`
                  : res.error ?? 'DNS lookup failed',
              );
            }}
            className="rounded bg-sky-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-sky-500"
          >
            Resolve A
          </button>
        </div>
      </div>
    </div>
  );
}
