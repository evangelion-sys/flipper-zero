'use client';

import React, { useState } from 'react';
import { ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import type { SyntheticWifiAp } from '@/core/virtual-os/wireless/WifiLabEngine';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

function computeApInterference(target: SyntheticWifiAp, allAps: SyntheticWifiAp[]): number {
  if (target.band === '5 GHz') return 12;
  let overlapCount = 0;
  for (const other of allAps) {
    if (other.id === target.id || other.band !== '2.4 GHz') continue;
    if (Math.abs(other.channel - target.channel) < 5) {
      overlapCount += 1;
    }
  }
  return Math.min(95, 18 + overlapCount * 32);
}

export function WifiLabPanel() {
  const revision = useVirtualOSStore((s) => s.revision);
  const selectWifiAp = useVirtualOSStore((s) => s.selectWifiAp);
  const connectWifiAp = useVirtualOSStore((s) => s.connectWifiAp);
  const disconnectWifi = useVirtualOSStore((s) => s.disconnectWifi);
  const configureWifiAp = useVirtualOSStore((s) => s.configureWifiAp);

  const kernel = getSharedVirtualOSKernel();
  void revision;
  const snap = kernel.wifi.getSnapshot();
  const selectedAp =
    snap.accessPoints.find((a) => a.id === snap.selectedApId) ?? snap.accessPoints[0];
  const networkingActive = kernel.services.isServiceActive('networking');

  const [ssidInput, setSsidInput] = useState(selectedAp.ssid);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSelectAp = (apId: string) => {
    selectWifiAp(apId);
    const ap = snap.accessPoints.find((a) => a.id === apId);
    if (ap) setSsidInput(ap.ssid);
    setFeedback(null);
  };

  return (
    <div className="space-y-4 text-xs text-slate-100">
      <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-200 flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
        <span>{snap.educationalBoundary}</span>
      </div>

      {!networkingActive && (
        <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-200">
          networking service is inactive. Start networking in Terminal or Process &amp; Services to associate wlan0.
        </div>
      )}

      {feedback && (
        <div className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-emerald-300">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 space-y-2">
          <div className="font-medium text-slate-300">Synthetic 802.11 Access Points</div>
          {snap.accessPoints.map((ap) => {
            const isConnected = snap.connectedApId === ap.id;
            const isSelected = snap.selectedApId === ap.id;
            const interference = computeApInterference(ap, snap.accessPoints);
            return (
              <button
                key={ap.id}
                type="button"
                onClick={() => handleSelectAp(ap.id)}
                className={`w-full rounded-lg border p-3 text-left transition ${
                  isSelected
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : 'border-slate-800 bg-[#121821] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium text-slate-100">
                    <Wifi
                      className={`h-3.5 w-3.5 ${
                        isConnected ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span>{ap.ssid}</span>
                    {isConnected && (
                      <span className="text-[11px] text-emerald-400">· Connected</span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                    {ap.rssiDbm} dBm
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                  {ap.band} · Ch {ap.channel} ({ap.channelWidthMhz} MHz) · {ap.security} · Interference{' '}
                  <span className={interference > 30 ? 'text-amber-300' : 'text-emerald-300'}>
                    {interference}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div>
                <div className="font-medium text-slate-100">{selectedAp.ssid}</div>
                <div className="font-mono text-[11px] text-slate-400">
                  BSSID {selectedAp.bssid} · {selectedAp.band}
                </div>
              </div>
              <div className="flex gap-2">
                {snap.connectedApId === selectedAp.id ? (
                  <button
                    type="button"
                    onClick={disconnectWifi}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/40 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/10"
                  >
                    <WifiOff className="h-3 w-3" />
                    Disconnect
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!networkingActive}
                    onClick={() => connectWifiAp(selectedAp.id)}
                    className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Wifi className="h-3 w-3" />
                    Connect Station
                  </button>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-300">{selectedAp.educationalNote}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Configure SSID</span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={ssidInput}
                    onChange={(e) => setSsidInput(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = configureWifiAp(selectedAp.id, { ssid: ssidInput });
                      setFeedback(res.ok ? 'SSID updated.' : res.error ?? 'Failed');
                    }}
                    className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    Set
                  </button>
                </div>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Channel</span>
                <select
                  aria-label="Wi-Fi Channel"
                  value={selectedAp.channel}
                  onChange={(e) => {
                    const ch = Number.parseInt(e.target.value, 10);
                    const res = configureWifiAp(selectedAp.id, { channel: ch });
                    setFeedback(res.ok ? `Channel set to ${ch}` : res.error ?? 'Failed');
                  }}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100"
                >
                  {selectedAp.band === '2.4 GHz'
                    ? [1, 3, 6, 11].map((ch) => (
                        <option key={ch} value={ch}>
                          Channel {ch} (2.4 GHz)
                        </option>
                      ))
                    : [36, 40, 44, 149].map((ch) => (
                        <option key={ch} value={ch}>
                          Channel {ch} (5 GHz)
                        </option>
                      ))}
                </select>
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0A0F14] p-3 space-y-2">
            <div className="font-medium text-slate-300">802.11 Association Handshake Log</div>
            <div className="max-h-40 overflow-y-auto space-y-1 font-mono text-[11px]">
              {snap.associationTimeline.length === 0 ? (
                <div className="text-slate-500">Connect station to observe 802.11 Probe/Auth/Assoc sequence.</div>
              ) : (
                snap.associationTimeline.map((ev) => (
                  <div key={ev.step} className="text-slate-300">
                    <span className="text-emerald-400">[{ev.phase.toUpperCase()}]</span>{' '}
                    {ev.detail}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
