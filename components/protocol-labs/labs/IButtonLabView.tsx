'use client';

import React from 'react';
import {
  buildOneWireRom,
  ONEWIRE_VIRTUAL_DEVICES,
} from '@/core/protocol-labs/fixtures/ibuttonFixtures';
import type { IButtonLabState } from '@/core/simulation/modules/protocols/IButtonLabModule';
import { useProtocolLabSession } from '@/hooks/useProtocolLabSession';
import { LabWorkspace } from '@/components/protocol-labs/shared/LabWorkspace';
import { SignalVisualizer } from '@/components/protocol-labs/shared/SignalVisualizer';
import { DataInspector, ProtocolInspector } from '@/components/protocol-labs/shared/ProtocolInspector';
import { Button } from '@/components/ui/button';

export function IButtonLabView() {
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
  } = useProtocolLabSession<IButtonLabState>('ibutton');

  const selectedDeviceId = moduleState?.selectedDeviceId ?? ONEWIRE_VIRTUAL_DEVICES[0].id;
  const compareDeviceId = moduleState?.compareDeviceId ?? null;
  const deviceAttached = moduleState?.deviceAttached ?? true;
  const presenceDetected = moduleState?.presenceDetected ?? false;

  const activeOneWire =
    ONEWIRE_VIRTUAL_DEVICES.find((d) => d.id === selectedDeviceId) ?? ONEWIRE_VIRTUAL_DEVICES[0];
  const compareOneWire = compareDeviceId
    ? ONEWIRE_VIRTUAL_DEVICES.find((d) => d.id === compareDeviceId) ?? null
    : null;

  const activeRom = buildOneWireRom(activeOneWire);
  const compareRom = compareOneWire ? buildOneWireRom(compareOneWire) : null;

  const controlsPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
      <div className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        1-Wire Bus &amp; Virtual Device Controls
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ibutton-device-select" className="font-medium text-foreground block">
          Synthetic 1-Wire Device
        </label>
        <select
          id="ibutton-device-select"
          value={selectedDeviceId}
          onChange={(e) =>
            void runAction(
              'select-device',
              { deviceId: e.target.value },
              `Selected 1-Wire model ${e.target.value}`,
            )
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          {ONEWIRE_VIRTUAL_DEVICES.map((dev) => (
            <option key={dev.id} value={dev.id}>
              {dev.name} (0x{dev.familyCodeHex})
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-muted-foreground">Virtual Bus Attachment</span>
        <Button
          type="button"
          size="sm"
          variant={deviceAttached ? 'secondary' : 'outline'}
          onClick={() =>
            void runAction(
              'toggle-attach',
              { attached: !deviceAttached },
              `${!deviceAttached ? 'Attached' : 'Detached'} 1-Wire virtual device`,
            )
          }
        >
          {deviceAttached ? 'Attached (Detach)' : 'Open Bus (Attach)'}
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ibutton-compare-select" className="font-medium text-foreground block">
          Compare ROM Profile
        </label>
        <select
          id="ibutton-compare-select"
          value={compareDeviceId ?? ''}
          onChange={(e) =>
            void runAction('set-compare', { deviceId: e.target.value || null })
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">None</option>
          {ONEWIRE_VIRTUAL_DEVICES.map((dev) => (
            <option key={dev.id} value={dev.id}>
              {dev.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const visualizationStage = (
    <div className="space-y-4">
      <SignalVisualizer
        title="1-Wire Open-Drain Reset & Presence Pulse Timing"
        subtitle="Idle HIGH (Pull-up) -> 480 µs Reset LOW -> Slave Presence Slot"
        xAxisLabel="Bus Time (µs)"
        yAxisLabel="Line Logic (HIGH=1, LOW=0)"
        waveform={moduleState?.waveform ?? []}
        mode="digital"
      />

      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h3 className="font-display text-sm font-semibold text-foreground">
            1-Wire Master ↔ Slave Bus Timeline
          </h3>
          <span className="font-mono text-xs text-emerald-400">
            {presenceDetected ? 'PRESENCE DETECTED' : 'NO PRESENCE / IDLE'}
          </span>
        </div>

        {(moduleState?.timeline ?? []).length === 0 ? (
          <div className="py-6 text-center text-xs font-mono text-muted-foreground">
            Click &quot;Run Reset &amp; Presence Probe&quot; to drive the virtual open-drain bus.
          </div>
        ) : (
          <div className="divide-y divide-border text-xs">
            {(moduleState?.timeline ?? []).map((item) => (
              <div key={item.step} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-emerald-400">
                    {item.step}. {item.actor} — {item.label}
                  </div>
                  <div className="text-muted-foreground">{item.detail}</div>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                  +{item.timeUs} µs
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {compareOneWire && compareRom && (
        <DataInspector
          title="1-Wire Synthetic ROM Profile Comparison"
          columns={['Field', activeOneWire.name, compareOneWire.name]}
          rows={[
            { id: 'fam', cells: ['Family Code (Byte 0)', `0x${activeOneWire.familyCodeHex}`, `0x${compareOneWire.familyCodeHex}`], accent: true },
            { id: 'rom', cells: ['64-Bit ROM', activeRom.fullRomFormatted, compareRom.fullRomFormatted] },
            { id: 'crc', cells: ['CRC-8 (Byte 7)', `0x${activeRom.crc8Hex}`, `0x${compareRom.crc8Hex}`] },
          ]}
        />
      )}
    </div>
  );

  const inspectorPanel = (
    <ProtocolInspector
      title="64-Bit ROM & Bus Inspector"
      subtitle={activeOneWire.conceptualNote}
      rows={[
        {
          label: 'Bus State',
          value: moduleState?.busInitialized ? 'Initialized (4.7k Pull-Up)' : 'Idle',
        },
        {
          label: 'Presence Pulse',
          value: presenceDetected ? 'Detected' : 'Not Detected',
          highlight: presenceDetected,
        },
        { label: 'Family Code', value: `0x${activeOneWire.familyCodeHex}` },
        {
          label: 'Fictional 64-bit ROM',
          value: moduleState?.fullRomFormatted ?? 'Probe bus to read',
        },
        {
          label: 'Dallas CRC-8',
          value: moduleState?.crc8Hex
            ? `0x${moduleState.crc8Hex} (${moduleState.crcValid ? 'Valid' : 'Invalid'})`
            : '--',
        },
        { label: 'Probes Run', value: String(moduleState?.probeCount ?? 0) },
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
      primaryActionLabel="Run Reset & Presence Probe"
      onPrimaryAction={() =>
        void runAction(
          'probe-bus',
          {},
          `Probed 1-Wire bus (${deviceAttached ? selectedDeviceId : 'open bus'})`,
        )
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
