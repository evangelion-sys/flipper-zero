'use client';

import React from 'react';
import {
  SUBGHZ_BAND_PRESETS,
  SUBGHZ_SAMPLE_SIGNALS,
  type SubGhzModulation,
} from '@/core/protocol-labs/fixtures/subghzFixtures';
import type { SubGhzLabState } from '@/core/simulation/modules/protocols/SubGhzLabModule';
import { useProtocolLabSession } from '@/hooks/useProtocolLabSession';
import { LabWorkspace } from '@/components/protocol-labs/shared/LabWorkspace';
import { SignalVisualizer } from '@/components/protocol-labs/shared/SignalVisualizer';
import { DataInspector, ProtocolInspector } from '@/components/protocol-labs/shared/ProtocolInspector';
import { Button } from '@/components/ui/button';

export function SubGhzLabView() {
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
  } = useProtocolLabSession<SubGhzLabState>('subghz');

  const frequencyMhz = moduleState?.frequencyMhz ?? 433.92;
  const modulation: SubGhzModulation = moduleState?.modulation ?? 'ASK_OOK';
  const amplitude = moduleState?.amplitude ?? 0.85;
  const noiseLevel = moduleState?.noiseLevel ?? 0.06;
  const sampleId = moduleState?.sampleId ?? SUBGHZ_SAMPLE_SIGNALS[0].id;
  const compareSampleId = moduleState?.compareSampleId ?? null;

  const activeSample =
    SUBGHZ_SAMPLE_SIGNALS.find((s) => s.id === sampleId) ?? SUBGHZ_SAMPLE_SIGNALS[0];

  const controlsPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
      <div className="font-display text-sm font-semibold text-foreground border-b border-border pb-2">
        RF Signal Synthesis Parameters
      </div>

      <div className="space-y-1.5">
        <label htmlFor="subghz-sample-select" className="font-medium text-foreground block">
          Synthetic Sample Signal
        </label>
        <select
          id="subghz-sample-select"
          value={sampleId}
          onChange={(e) =>
            void runAction(
              'configure',
              { sampleId: e.target.value, applySamplePreset: true },
              `Loaded synthetic sample ${e.target.value}`,
            )
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          {SUBGHZ_SAMPLE_SIGNALS.map((sample) => (
            <option key={sample.id} value={sample.id}>
              {sample.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="subghz-freq-select" className="font-medium text-foreground block">
          Simulated Frequency Band
        </label>
        <select
          id="subghz-freq-select"
          value={frequencyMhz}
          onChange={(e) =>
            void runAction(
              'configure',
              { frequencyMhz: Number(e.target.value) },
              `Tuned simulated frequency to ${e.target.value} MHz`,
            )
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 font-mono text-xs text-foreground"
        >
          {SUBGHZ_BAND_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.frequencyMhz}>
              {preset.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <div className="font-medium text-foreground">Modulation Scheme</div>
        <div className="grid grid-cols-2 gap-2">
          {(['ASK_OOK', 'FSK_2'] as const).map((mod) => (
            <Button
              key={mod}
              type="button"
              size="sm"
              variant={modulation === mod ? 'default' : 'outline'}
              onClick={() =>
                void runAction('configure', { modulation: mod }, `Set modulation ${mod}`)
              }
            >
              {mod === 'ASK_OOK' ? 'ASK / OOK' : '2-FSK'}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="subghz-amp-slider" className="font-medium text-foreground">
            Carrier Amplitude
          </label>
          <span className="font-mono tabular-nums text-emerald-400">
            {amplitude.toFixed(2)} ({Math.round(amplitude * 100)}%)
          </span>
        </div>
        <input
          id="subghz-amp-slider"
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={amplitude}
          onChange={(e) =>
            void runAction('configure', { amplitude: Number(e.target.value) })
          }
          className="w-full accent-emerald-500 cursor-pointer"
        />
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="subghz-noise-slider" className="font-medium text-foreground">
            Synthetic Noise Level
          </label>
          <span className="font-mono tabular-nums text-amber-400">
            {noiseLevel.toFixed(2)} ({Math.round(noiseLevel * 100)}%)
          </span>
        </div>
        <input
          id="subghz-noise-slider"
          type="range"
          min={0}
          max={0.6}
          step={0.05}
          value={noiseLevel}
          onChange={(e) =>
            void runAction('configure', { noiseLevel: Number(e.target.value) })
          }
          className="w-full accent-amber-500 cursor-pointer"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="subghz-compare-select" className="font-medium text-foreground block">
          Compare Against Secondary Signal
        </label>
        <select
          id="subghz-compare-select"
          value={compareSampleId ?? ''}
          onChange={(e) =>
            void runAction('configure', {
              compareSampleId: e.target.value ? e.target.value : null,
            })
          }
          className="w-full h-9 rounded border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">None (Single Trace)</option>
          {SUBGHZ_SAMPLE_SIGNALS.map((sample) => (
            <option key={sample.id} value={sample.id}>
              {sample.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const visualizationStage = (
    <div className="space-y-4">
      <SignalVisualizer
        title={`${frequencyMhz.toFixed(2)} MHz · ${modulation === 'ASK_OOK' ? 'ASK / OOK' : '2-FSK'} Synthetic Waveform`}
        subtitle={activeSample.description}
        xAxisLabel="Symbol Time (µs)"
        yAxisLabel="Carrier Envelope (Vnorm)"
        waveform={moduleState?.waveform ?? []}
        compareWaveform={moduleState?.compareWaveform ?? []}
        compareLabel={compareSampleId ?? undefined}
        spectrum={moduleState?.spectrum ?? []}
        mode="analog"
      />

      <DataInspector
        title="Synthetic Packet Structure Breakdown"
        columns={['Field', 'Binary Bits', 'Educational Meaning']}
        rows={activeSample.packetFields.map((field) => ({
          id: field.name,
          cells: [field.name, field.bits, field.meaning],
          accent: field.name === 'Preamble' || field.name === 'Sync Word',
        }))}
      />
    </div>
  );

  const inspectorPanel = (
    <ProtocolInspector
      title="Signal Parameters"
      subtitle="Simulated radio & timing metrics"
      rows={[
        { label: 'Frequency (Sim)', value: `${frequencyMhz.toFixed(2)} MHz`, highlight: true },
        { label: 'Wavelength (λ)', value: `${moduleState?.wavelengthMeters ?? 0.691} m` },
        { label: 'Bandwidth', value: `${moduleState?.bandwidthKhz ?? 80} kHz` },
        { label: 'Modulation', value: modulation },
        { label: 'Symbol Rate', value: `${activeSample.symbolRateBaud} baud` },
        { label: 'Est. SNR Margin', value: `${moduleState?.snrDbEstimate ?? 0} dB` },
        { label: 'Signals Generated', value: String(moduleState?.generationCount ?? 0) },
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
      primaryActionLabel="Generate Signal"
      onPrimaryAction={() =>
        void runAction(
          'generate',
          {},
          `Generated ${frequencyMhz} MHz ${modulation} synthetic waveform`,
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
