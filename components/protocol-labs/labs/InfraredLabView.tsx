'use client';

import React from 'react';
import {
  IR_PROTOCOL_PROFILES,
  IR_SAMPLE_COMMANDS,
  type IrProtocolId,
} from '@/core/protocol-labs/fixtures/infraredFixtures';
import type { InfraredLabState } from '@/core/simulation/modules/protocols/InfraredLabModule';
import { useProtocolLabSession } from '@/hooks/useProtocolLabSession';
import { LabWorkspace } from '@/components/protocol-labs/shared/LabWorkspace';
import { SignalVisualizer } from '@/components/protocol-labs/shared/SignalVisualizer';
import { ProtocolInspector } from '@/components/protocol-labs/shared/ProtocolInspector';
import { cn } from '@/lib/utils';

export function InfraredLabView() {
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
  } = useProtocolLabSession<InfraredLabState>('infrared');

  const protocolId: IrProtocolId = moduleState?.protocolId ?? 'NEC_EDU';
  const compareProtocolId: IrProtocolId | null = moduleState?.compareProtocolId ?? null;
  const carrierKhz = moduleState?.carrierKhz ?? 38;
  const addressHex = moduleState?.addressHex ?? '0x04';
  const commandHex = moduleState?.commandHex ?? '0x1A';
  const pulses = moduleState?.pulses ?? [];
  const selectedPulseIndex = moduleState?.selectedPulseIndex ?? null;
  const selectedPulse =
    selectedPulseIndex !== null ? pulses.find((p) => p.index === selectedPulseIndex) ?? null : null;

  const controlsPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
      <div className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        IR Protocol &amp; Carrier Controls
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ir-sample-select" className="font-medium text-foreground block">
          Fictional Command Preset
        </label>
        <select
          id="ir-sample-select"
          onChange={(e) => {
            if (!e.target.value) return;
            void runAction(
              'select-sample',
              { sampleId: e.target.value },
              `Loaded IR preset ${e.target.value}`,
            );
          }}
          defaultValue=""
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">Choose preset command...</option>
          {IR_SAMPLE_COMMANDS.map((cmd) => (
            <option key={cmd.id} value={cmd.id}>
              {cmd.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ir-protocol-select" className="font-medium text-foreground block">
          Protocol Profile
        </label>
        <select
          id="ir-protocol-select"
          value={protocolId}
          onChange={(e) =>
            void runAction(
              'configure',
              { protocolId: e.target.value as IrProtocolId },
              `Switched IR protocol to ${e.target.value}`,
            )
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          {IR_PROTOCOL_PROFILES.map((prof) => (
            <option key={prof.id} value={prof.id}>
              {prof.name} ({prof.encodingMethod})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="ir-carrier-slider" className="font-medium text-foreground">
            Simulated Carrier Frequency
          </label>
          <span className="font-mono tabular-nums text-emerald-400">{carrierKhz} kHz</span>
        </div>
        <input
          id="ir-carrier-slider"
          type="range"
          min={32}
          max={44}
          step={1}
          value={carrierKhz}
          onChange={(e) =>
            void runAction('configure', { carrierKhz: Number(e.target.value) })
          }
          className="w-full accent-emerald-500 cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label htmlFor="ir-address-input" className="font-medium text-foreground block">
            Address (Hex)
          </label>
          <input
            id="ir-address-input"
            type="text"
            value={addressHex}
            onChange={(e) =>
              void runAction('configure', { addressHex: e.target.value })
            }
            className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="ir-command-input" className="font-medium text-foreground block">
            Command (Hex)
          </label>
          <input
            id="ir-command-input"
            type="text"
            value={commandHex}
            onChange={(e) =>
              void runAction('configure', { commandHex: e.target.value })
            }
            className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-xs text-foreground"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="ir-compare-select" className="font-medium text-foreground block">
          Compare With Encoding
        </label>
        <select
          id="ir-compare-select"
          value={compareProtocolId ?? ''}
          onChange={(e) =>
            void runAction('configure', {
              compareProtocolId: e.target.value ? (e.target.value as IrProtocolId) : null,
            })
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">None</option>
          {IR_PROTOCOL_PROFILES.map((prof) => (
            <option key={prof.id} value={prof.id}>
              {prof.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const visualizationStage = (
    <div className="space-y-4">
      <SignalVisualizer
        title={`${protocolId} Modulated Envelope (${carrierKhz} kHz Carrier)`}
        subtitle={`Address ${addressHex} · Command ${commandHex}`}
        xAxisLabel="Pulse Time (µs)"
        yAxisLabel="IR Diode Envelope"
        waveform={moduleState?.waveform ?? []}
        compareWaveform={moduleState?.compareWaveform ?? []}
        compareLabel={compareProtocolId ?? undefined}
        mode="digital"
      />

      {/* Interactive Selectable Pulse Sequence */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Interactive Pulse Timing Sequence (Click any segment to inspect)
          </h3>
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {pulses.length} segments
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {pulses.map((seg) => {
            const selected = seg.index === selectedPulseIndex;
            return (
              <button
                key={seg.index}
                type="button"
                onClick={() => void runAction('select-pulse', { index: seg.index })}
                aria-pressed={selected}
                className={cn(
                  'rounded border px-2 py-1 font-mono text-[11px] cursor-pointer transition-colors',
                  selected
                    ? 'border-primary bg-primary/20 text-foreground'
                    : seg.kind === 'mark'
                      ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {seg.kind === 'mark' ? 'MARK' : 'SPACE'} {seg.durationUs}µs
              </button>
            );
          })}
        </div>

        {selectedPulse && (
          <div className="rounded border border-border bg-background/60 px-3 py-2 text-xs font-mono text-foreground">
            Selected Segment #{selectedPulse.index}: {selectedPulse.label} ·{' '}
            {selectedPulse.kind.toUpperCase()} ({selectedPulse.durationUs} µs)
          </div>
        )}
      </div>
    </div>
  );

  const inspectorPanel = (
    <ProtocolInspector
      title="Synthetic IR Decoder Result"
      subtitle={
        moduleState?.decodedSummary.carrierWarning ??
        'Carrier matches nominal receiver filter window'
      }
      rows={[
        {
          label: 'Decoded Profile',
          value: moduleState?.decodedSummary.decodedProtocol ?? protocolId,
          highlight: true,
        },
        { label: 'Carrier Frequency', value: `${carrierKhz} kHz` },
        { label: 'Address Field', value: moduleState?.decodedSummary.addressValue ?? addressHex },
        { label: 'Command Field', value: moduleState?.decodedSummary.commandValue ?? commandHex },
        { label: 'Pulse Count', value: String(pulses.length) },
        { label: 'Frames Synthesized', value: String(moduleState?.framesGenerated ?? 0) },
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
      primaryActionLabel="Generate & Decode Frame"
      onPrimaryAction={() =>
        void runAction(
          'generate',
          {},
          `Generated ${protocolId} (${carrierKhz} kHz) ${addressHex}/${commandHex}`,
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
