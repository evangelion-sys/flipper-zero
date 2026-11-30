'use client';

import React, { useState } from 'react';
import { BLE_VIRTUAL_PERIPHERALS } from '@/core/protocol-labs/fixtures/bleFixtures';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';
import { useProtocolLabSession } from '@/hooks/useProtocolLabSession';
import { LabWorkspace } from '@/components/protocol-labs/shared/LabWorkspace';
import { DataInspector, ProtocolInspector } from '@/components/protocol-labs/shared/ProtocolInspector';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function BleLabView() {
  const {
    labMeta,
    deviceId,
    seed,
    setSeed,
    selectDevice,
    compatibility,
    sessionSnapshot,
    moduleState,
    sessionLogs,
    lastError,
    runAction,
    handleStart,
    handlePause,
    handleResume,
    handleStop,
    handleReset,
    handleRepeatWithSeed,
    logChallengeValidation,
  } = useProtocolLabSession<BleLabState>('ble');

  const [writeInputs, setWriteInputs] = useState<Record<string, string>>({});

  const selectedPeripheralId =
    moduleState?.selectedPeripheralId ?? BLE_VIRTUAL_PERIPHERALS[0].id;
  const activePeripheral =
    BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === selectedPeripheralId) ??
    BLE_VIRTUAL_PERIPHERALS[0];
  const isConnected = moduleState?.connectionState === 'connected';
  const notificationsEnabled = moduleState?.notificationsEnabled ?? false;
  const charValues = moduleState?.characteristicValues ?? {};

  const controlsPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
      <div className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        Virtual BLE Scanner &amp; Connection Controls
      </div>

      <div className="space-y-1.5">
        <div className="font-medium text-foreground">Discovered Synthetic Peripherals</div>
        <div className="space-y-1.5">
          {BLE_VIRTUAL_PERIPHERALS.map((periph) => {
            const selected = periph.id === selectedPeripheralId;
            return (
              <button
                key={periph.id}
                type="button"
                onClick={() =>
                  void runAction(
                    'select-peripheral',
                    { peripheralId: periph.id },
                    `Selected virtual BLE peripheral ${periph.localName}`,
                  )
                }
                aria-pressed={selected}
                className={cn(
                  'w-full rounded border px-3 py-2 text-left cursor-pointer transition-colors',
                  selected
                    ? 'border-primary bg-primary/10 text-foreground'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                <div className="font-mono font-semibold text-foreground">{periph.localName}</div>
                <div className="font-mono text-[11px] text-muted-foreground">
                  {periph.syntheticAddress} · {periph.rssiDbm} dBm · {periph.advertisedServiceUuids.join(', ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {!isConnected ? (
          <Button
            type="button"
            size="sm"
            className="flex-1"
            onClick={() =>
              void runAction(
                'connect',
                {},
                `Connected virtual GATT link to ${activePeripheral.localName}`,
              )
            }
          >
            Connect Virtual Peripheral
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="flex-1"
            onClick={() =>
              void runAction('disconnect', {}, `Disconnected ${activePeripheral.localName}`)
            }
          >
            Disconnect
          </Button>
        )}
      </div>

      {isConnected && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <Button
            type="button"
            size="sm"
            variant={notificationsEnabled ? 'secondary' : 'outline'}
            onClick={() =>
              void runAction(
                'toggle-notifications',
                { enabled: !notificationsEnabled },
                `${!notificationsEnabled ? 'Enabled' : 'Disabled'} BLE CCCD notifications`,
              )
            }
          >
            {notificationsEnabled ? 'Disable Notifications' : 'Enable Notifications'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              void runAction('emit-notification', {}, 'Triggered synthetic BLE notification')
            }
          >
            Emit Notify Event
          </Button>
        </div>
      )}
    </div>
  );

  const visualizationStage = (
    <div className="space-y-4">
      {/* Advertising Discovery Timeline */}
      <DataInspector
        title="Virtual BLE Advertising PDUs (Channels 37 / 38 / 39)"
        columns={['Local Name', 'Channel', 'RSSI', 'Advertised UUIDs']}
        rows={
          (moduleState?.advertisingEvents ?? []).length === 0
            ? [
                {
                  id: 'empty-adv',
                  cells: ['No scan run yet', '--', '--', 'Click Scan Virtual Advertising'],
                },
              ]
            : (moduleState?.advertisingEvents ?? []).map((evt) => {
                const full = BLE_VIRTUAL_PERIPHERALS.find((p) => p.id === evt.id);
                return {
                  id: evt.id,
                  cells: [
                    evt.localName,
                    `CH ${evt.channel}`,
                    `${evt.rssiDbm} dBm`,
                    full?.advertisedServiceUuids.join(', ') ?? '--',
                  ],
                  accent: evt.id === selectedPeripheralId,
                };
              })
        }
      />

      {/* Interactive GATT Hierarchy Explorer */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h3 className="font-display text-sm font-semibold text-foreground">
            GATT Explorer · {activePeripheral.localName}
          </h3>
          <span
            className={cn(
              'font-mono text-xs uppercase',
              isConnected ? 'text-emerald-400' : 'text-muted-foreground',
            )}
          >
            {isConnected ? 'GATT CONNECTED' : 'DISCONNECTED (READ-ONLY VIEW)'}
          </span>
        </div>

        <div className="space-y-4">
          {activePeripheral.services.map((service) => (
            <div key={service.uuid} className="rounded-md border border-border bg-background/40 p-3 space-y-2.5">
              <div className="font-mono text-xs text-emerald-400 font-semibold">
                Service {service.uuid} · {service.name}
              </div>

              <div className="divide-y divide-border">
                {service.characteristics.map((ch) => {
                  const currentVal = charValues[ch.uuid] ?? ch.initialValue;
                  const inputVal =
                    writeInputs[ch.uuid] ?? ch.allowedWriteValues?.[1] ?? ch.initialValue;

                  return (
                    <div key={ch.uuid} className="py-2.5 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-foreground">
                            {ch.uuid} · {ch.name}
                          </span>
                          <div className="text-[11px] text-muted-foreground">{ch.descriptorNote}</div>
                        </div>
                        <span className="font-mono text-emerald-300">{currentVal}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground uppercase">
                          [{ch.properties.join(' / ')}]
                        </span>
                        {ch.properties.includes('read') && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!isConnected}
                            onClick={() =>
                              void runAction(
                                'read-characteristic',
                                { uuid: ch.uuid },
                                `Read BLE characteristic ${ch.uuid}`,
                              )
                            }
                          >
                            Read
                          </Button>
                        )}
                        {ch.properties.includes('write') && (
                          <div className="flex items-center gap-1.5">
                            {ch.allowedWriteValues ? (
                              <select
                                aria-label={`Value for ${ch.uuid}`}
                                value={inputVal}
                                onChange={(e) =>
                                  setWriteInputs((prev) => ({
                                    ...prev,
                                    [ch.uuid]: e.target.value,
                                  }))
                                }
                                className="h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground"
                              >
                                {ch.allowedWriteValues.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type="text"
                                aria-label={`Write value for ${ch.uuid}`}
                                value={inputVal}
                                onChange={(e) =>
                                  setWriteInputs((prev) => ({
                                    ...prev,
                                    [ch.uuid]: e.target.value,
                                  }))
                                }
                                className="h-8 w-28 rounded border border-border bg-background px-2 font-mono text-xs text-foreground"
                              />
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={!isConnected}
                              onClick={() =>
                                void runAction(
                                  'write-characteristic',
                                  { uuid: ch.uuid, value: inputVal },
                                  `Wrote "${inputVal}" to ${ch.uuid}`,
                                )
                              }
                            >
                              Write
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notifications Stream */}
      {(moduleState?.notifications ?? []).length > 0 && (
        <DataInspector
          title="Recent GATT Notifications"
          columns={['Seq', 'Characteristic', 'Payload Value', 'Clock']}
          rows={(moduleState?.notifications ?? []).slice(0, 6).map((n) => ({
            id: `${n.sequence}`,
            cells: [`#${n.sequence}`, n.characteristicUuid, n.value, `${n.timestampMs} ms`],
            accent: true,
          }))}
        />
      )}
    </div>
  );

  const inspectorPanel = (
    <ProtocolInspector
      title="BLE Link & GATT Telemetry"
      subtitle={activePeripheral.manufacturerNote}
      rows={[
        { label: 'Target Peripheral', value: activePeripheral.localName },
        { label: 'Synthetic MAC', value: activePeripheral.syntheticAddress },
        {
          label: 'Connection State',
          value: isConnected ? 'Connected' : 'Disconnected',
          highlight: isConnected,
        },
        {
          label: 'CCCD Notifications',
          value: notificationsEnabled ? 'Subscribed' : 'Disabled',
        },
        { label: 'Reads / Writes', value: `${moduleState?.readCount ?? 0} / ${moduleState?.writeCount ?? 0}` },
        { label: 'Notifications Rx', value: String(moduleState?.notificationCount ?? 0) },
      ]}
    />
  );

  return (
    <LabWorkspace
      lab={labMeta}
      deviceId={deviceId}
      seed={seed}
      compatibility={compatibility}
      sessionSnapshot={sessionSnapshot}
      moduleState={moduleState}
      logs={sessionLogs}
      lastError={lastError}
      primaryActionLabel="Scan Virtual Advertising"
      onPrimaryAction={() =>
        void runAction('scan', {}, 'Scanned synthetic BLE advertising channels')
      }
      onSelectDevice={selectDevice}
      onChangeSeed={setSeed}
      onStart={() => void handleStart()}
      onPause={() => void handlePause()}
      onResume={() => void handleResume()}
      onStop={() => void handleStop()}
      onReset={() => void handleReset()}
      onRepeatSeed={(s) => void handleRepeatWithSeed(s)}
      onChallengeValidated={logChallengeValidation}
      controlsPanel={controlsPanel}
      visualizationStage={visualizationStage}
      inspectorPanel={inspectorPanel}
    />
  );
}
