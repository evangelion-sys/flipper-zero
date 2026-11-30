'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { PACKET_ASSUMPTION_NOTE } from '@/core/virtual-os/networking/NetworkEngine';
import type { SyntheticPacketProtocol } from '@/core/virtual-os/networking/NetworkTypes';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

const PROTOCOL_FILTERS: readonly ('ALL' | SyntheticPacketProtocol)[] = [
  'ALL',
  'ICMP',
  'DNS',
  'DHCP',
  'ARP',
  'TCP',
  'UDP',
  'IPv6',
];

export function PacketAnalyzerPanel() {
  const revision = useVirtualOSStore((s) => s.revision);
  const clearPackets = useVirtualOSStore((s) => s.clearPackets);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const packets = kernel.network.listPackets();
  const [filterProtocol, setFilterProtocol] = useState<'ALL' | SyntheticPacketProtocol>('ALL');
  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(null);

  const filtered =
    filterProtocol === 'ALL'
      ? packets
      : packets.filter((p) => p.protocol === filterProtocol);

  const selectedPacket =
    filtered.find((p) => p.id === selectedPacketId) ?? filtered[0] ?? null;

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0D1218] p-4 space-y-3 text-xs text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium">Synthetic Packet Analyzer</h3>
          <p className="text-[11px] text-slate-400">
            Bounded ring buffer ({packets.length}/200 frames) · Inspect L2, L3, and L4 structure.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PROTOCOL_FILTERS.map((proto) => (
            <button
              key={proto}
              type="button"
              onClick={() => setFilterProtocol(proto)}
              className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                filterProtocol === proto
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {proto}
            </button>
          ))}
          <button
            type="button"
            onClick={clearPackets}
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 overflow-x-auto max-h-64 overflow-y-auto rounded-lg border border-slate-800 bg-[#080B0F]">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-slate-500">
              No synthetic packets captured yet. Run Ping, Traceroute, DHCP Renew, DNS Resolve, or Send Probe.
            </div>
          ) : (
            <table className="w-full text-left font-mono text-[11px]">
              <thead className="sticky top-0 bg-[#10161D] border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-2 py-1.5">#</th>
                  <th className="px-2 py-1.5">Proto</th>
                  <th className="px-2 py-1.5">Source</th>
                  <th className="px-2 py-1.5">Destination</th>
                  <th className="px-2 py-1.5">Status</th>
                  <th className="px-2 py-1.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((pkt) => (
                  <tr
                    key={pkt.id}
                    onClick={() => setSelectedPacketId(pkt.id)}
                    className={`cursor-pointer ${
                      selectedPacket?.id === pkt.id
                        ? 'bg-emerald-500/15'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-2 py-1.5 text-slate-500 tabular-nums">{pkt.sequence}</td>
                    <td className="px-2 py-1.5 text-emerald-300">{pkt.protocol}</td>
                    <td className="px-2 py-1.5 text-slate-300">{pkt.srcIp}</td>
                    <td className="px-2 py-1.5 text-slate-300">{pkt.dstIp}</td>
                    <td
                      className={`px-2 py-1.5 ${
                        pkt.deliveryStatus === 'delivered'
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {pkt.deliveryStatus}
                    </td>
                    <td className="px-2 py-1.5 text-slate-400 truncate max-w-[200px]">
                      {pkt.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="lg:col-span-5 rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-2.5 max-h-64 overflow-y-auto">
          {selectedPacket ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-mono font-medium text-emerald-300">
                  {selectedPacket.id} · {selectedPacket.protocol}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {selectedPacket.sizeBytes} bytes · TTL {selectedPacket.ttl}
                </span>
              </div>

              <div className="rounded border border-slate-800/80 bg-[#0A0F14] p-2 space-y-1">
                <div className="text-[11px] font-medium text-slate-200">L2 / L3 Addressing</div>
                <div className="grid grid-cols-1 gap-0.5 font-mono text-[10px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">srcMac:</span>
                    <span className="text-slate-200">{selectedPacket.srcMac}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">dstMac:</span>
                    <span className="text-slate-200">{selectedPacket.dstMac}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">srcIp:</span>
                    <span className="text-slate-200">{selectedPacket.srcIp}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">dstIp:</span>
                    <span className="text-slate-200">{selectedPacket.dstIp}</span>
                  </div>
                </div>
              </div>

              <div className="rounded border border-slate-800/80 bg-[#0A0F14] p-2 space-y-1">
                <div className="text-[11px] font-medium text-slate-200">Protocol Headers</div>
                <div className="grid grid-cols-1 gap-0.5 font-mono text-[10px]">
                  {Object.entries(selectedPacket.headers).map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-2">
                      <span className="text-slate-500">{key}:</span>
                      <span className="text-slate-200 text-right truncate">{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded border border-slate-800/80 bg-[#0A0F14] p-2 space-y-1">
                <div className="text-[11px] font-medium text-slate-200">Payload Preview</div>
                <div className="font-mono text-[10px] text-slate-300 break-words">
                  {selectedPacket.payloadPreview}
                </div>
              </div>
            </>
          ) : (
            <div className="text-slate-500">Select a captured packet to inspect layers.</div>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500">{PACKET_ASSUMPTION_NOTE}</p>
    </div>
  );
}
