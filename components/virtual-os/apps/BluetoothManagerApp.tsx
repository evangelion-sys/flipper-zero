'use client';

import React from 'react';
import { Bluetooth, Link2, Radio, Unlink } from 'lucide-react';
import { BLE_VIRTUAL_PERIPHERALS } from '@/core/protocol-labs/fixtures/bleFixtures';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function BluetoothManagerApp({
  bleState,
  onTriggerBle,
}: {
  bleState: BleLabState | null;
  onTriggerBle: (
    action: string,
    payload?: Record<string, unknown>,
    historySummary?: string,
  ) => Promise<void>;
}) {
  const revision = useVirtualOSStore((s) => s.revision);
  const kernel = getSharedVirtualOSKernel();
  const btActive = kernel.services.isServiceActive('bluetooth');
  void revision;

  const selectedId = bleState?.selectedPeripheralId ?? BLE_VIRTUAL_PERIPHERALS[0].id;
  const selectedPeripheral =
    BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === selectedId) ?? BLE_VIRTUAL_PERIPHERALS[0];
  const connected = bleState?.connectionState === 'connected';

  return (
    <div className="h-full overflow-y-auto bg-[#0D1218] p-4 text-slate-100 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium flex items-center gap-1.5">
            <Bluetooth className="h-4 w-4 text-sky-400" />
            <span>Bluetooth LE Manager (Phase 5 BleLabModule Bridge)</span>
          </h3>
          <p className="text-[11px] text-slate-400">
            Reuses the Phase 5 BleLabModule GATT client · bluetooth.service:{' '}
            <span className={btActive ? 'text-emerald-400' : 'text-amber-300'}>
              {btActive ? 'active' : 'inactive'}
            </span>
          </p>
        </div>
        <button
          type="button"
          disabled={!btActive}
          onClick={() => void onTriggerBle('scan', {}, 'BLE advertising scan from Flipper One OS')}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] hover:bg-slate-700 disabled:opacity-50"
        >
          <Radio className="h-3.5 w-3.5 text-sky-400" />
          Scan Synthetic Nodes
        </button>
      </div>

      {!btActive && (
        <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-200">
          bluetooth.service is stopped. Enable it via Process & Services Manager or &quot;systemctl start bluetooth&quot;.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 space-y-2">
          <div className="text-[11px] font-medium text-slate-400">Virtual BLE Peripherals</div>
          {BLE_VIRTUAL_PERIPHERALS.map((p) => {
            const isSel = p.id === selectedPeripheral.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={!btActive}
                onClick={() =>
                  void onTriggerBle('select-peripheral', { peripheralId: p.id })
                }
                className={`w-full rounded-lg border p-2.5 text-left transition ${
                  isSel
                    ? 'border-sky-500/70 bg-sky-500/10'
                    : 'border-slate-800 bg-[#121821] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between font-medium text-slate-100">
                  <span>{p.localName}</span>
                  <span className="font-mono text-[11px] text-sky-300 tabular-nums">
                    {p.rssiDbm} dBm
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                  {p.syntheticAddress} · {p.services.length} services
                </div>
              </button>
            );
          })}
        </div>

        <div className="md:col-span-7 rounded-lg border border-slate-800 bg-[#10161D] p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <div>
              <div className="font-medium text-slate-100">{selectedPeripheral.localName}</div>
              <div className="text-[11px] text-slate-400">
                {selectedPeripheral.manufacturerNote}
              </div>
            </div>
            {connected ? (
              <button
                type="button"
                onClick={() => void onTriggerBle('disconnect', {}, `Disconnected ${selectedPeripheral.localName}`)}
                className="inline-flex items-center gap-1 rounded border border-rose-500/40 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/10"
              >
                <Unlink className="h-3 w-3" />
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                disabled={!btActive}
                onClick={() => void onTriggerBle('connect', {}, `Connected ${selectedPeripheral.localName}`)}
                className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1 text-[11px] text-white hover:bg-sky-500 disabled:opacity-50"
              >
                <Link2 className="h-3 w-3" />
                Connect GATT
              </button>
            )}
          </div>

          <div className="space-y-2">
            {selectedPeripheral.services.map((svc) => (
              <div key={svc.uuid} className="rounded border border-slate-800 bg-[#0A0F14] p-2 space-y-1.5">
                <div className="font-mono text-[11px] text-sky-300">
                  Service {svc.uuid} · {svc.name}
                </div>
                {svc.characteristics.map((ch) => {
                  const val =
                    bleState?.characteristicValues?.[ch.uuid] ?? ch.initialValue;
                  return (
                    <div
                      key={ch.uuid}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/60 pt-1.5"
                    >
                      <div>
                        <div className="font-mono text-[11px] text-slate-200">
                          {ch.name} ({ch.uuid})
                        </div>
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          Value: <span className="text-emerald-300 font-mono">{val}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {ch.properties.includes('read') && (
                          <button
                            type="button"
                            disabled={!connected || !btActive}
                            onClick={() =>
                              void onTriggerBle('read-characteristic', { uuid: ch.uuid })
                            }
                            className="rounded border border-slate-700 px-2 py-0.5 text-[10px] text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                          >
                            Read
                          </button>
                        )}
                        {ch.properties.includes('notify') && (
                          <button
                            type="button"
                            disabled={!connected || !btActive}
                            onClick={() => void onTriggerBle('toggle-notifications', {})}
                            className="rounded border border-slate-700 px-2 py-0.5 text-[10px] text-sky-300 hover:bg-slate-800 disabled:opacity-40"
                          >
                            {bleState?.notificationsEnabled ? 'Stop Notify' : 'Notify'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
