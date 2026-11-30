'use client';

import React from 'react';
import { Play } from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import type { SpiLabState } from '@/core/simulation/modules/electronics/SpiLabModule';
import {
  SPI_CLOCK_KHZ_PRESETS,
  SPI_MODE_DEFINITIONS,
  type SpiMode,
} from '@/core/electronics/serialProtocols';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function SpiLabView() {
  const {
    labMeta,
    deviceId,
    seed,
    setSeed,
    selectDevice,
    compatibility,
    sessionSnapshot,
    moduleState,
    gpioPins,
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
  } = useElectronicsLabSession<SpiLabState>('spi');

  const mode = moduleState?.mode ?? 0;
  const clockKhz = moduleState?.clockKhz ?? 1000;
  const cycles = moduleState?.cycles ?? [];
  const selectedCycle =
    cycles.find((c) => c.cycleIndex === moduleState?.selectedCycleIndex) ?? cycles[0] ?? null;

  const mainWorkspace = (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-3">
          {/* SPI Mode 0-3 Selector */}
          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase text-muted-foreground">
              SPI Clock Mode (CPOL / CPHA)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SPI_MODE_DEFINITIONS.map((m) => (
                <button
                  key={m.mode}
                  type="button"
                  onClick={() => void runAction('configure', { mode: m.mode })}
                  className={cn(
                    'rounded border p-2 text-left transition-colors cursor-pointer',
                    mode === m.mode
                      ? 'border-primary bg-primary/15 text-foreground'
                      : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                  )}
                >
                  <div className="font-mono font-semibold">Mode {m.mode}</div>
                  <div className="font-mono text-[10px]">
                    CPOL={m.cpol} · CPHA={m.cpha}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Clock + Payload */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase text-muted-foreground">
                Simulated SCLK Frequency (kHz)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SPI_CLOCK_KHZ_PRESETS.map((khz) => (
                  <Button
                    key={khz}
                    type="button"
                    size="sm"
                    variant={clockKhz === khz ? 'default' : 'outline'}
                    onClick={() => void runAction('configure', { clockKhz: khz })}
                  >
                    {khz >= 1000 ? `${khz / 1000} MHz` : `${khz} kHz`}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="spi-hex-input" className="font-mono text-muted-foreground">
                MOSI Hex (1–4B):
              </label>
              <input
                id="spi-hex-input"
                type="text"
                value={moduleState?.mosiHexInput ?? '9F 01'}
                onChange={(e) => void runAction('configure', { mosiHexInput: e.target.value })}
                className="h-9 flex-1 min-w-[120px] rounded border border-border bg-background px-3 font-mono text-foreground"
              />
              <Button
                type="button"
                size="sm"
                disabled={!compatibility?.compatible}
                onClick={() =>
                  void runAction(
                    'transfer',
                    { mosiHexInput: moduleState?.mosiHexInput ?? '9F 01' },
                    `SPI Mode ${mode} transfer "${moduleState?.mosiHexInput ?? '9F 01'}"`,
                  )
                }
              >
                <Play className="h-3.5 w-3.5" />
                <span>Execute SPI Burst</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Clock Cycle Bit Matrix */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="font-medium text-foreground">
            Synchronized SCLK Bit Matrix ({cycles.length} clock cycles)
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            Click any cycle to inspect MOSI/MISO
          </span>
        </div>

        <div className="flex flex-wrap gap-1">
          {cycles.map((c) => {
            const active = c.cycleIndex === moduleState?.selectedCycleIndex;
            return (
              <button
                key={c.cycleIndex}
                type="button"
                onClick={() => void runAction('select-cycle', { cycleIndex: c.cycleIndex })}
                className={cn(
                  'rounded border px-2 py-1.5 font-mono text-[10px] cursor-pointer transition-colors min-w-[46px]',
                  active
                    ? 'border-primary bg-primary/20 text-foreground'
                    : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                )}
              >
                <div>C{c.cycleIndex}</div>
                <div className="text-sky-300">M:{c.mosiBit}</div>
                <div className="text-amber-300">S:{c.misoBit}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const modeDef = SPI_MODE_DEFINITIONS.find((m) => m.mode === (mode as SpiMode)) ?? SPI_MODE_DEFINITIONS[0];

  const inspectorPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
      <div className="font-medium text-foreground border-b border-border pb-2">
        SPI Full-Duplex &amp; Mode Inspector
      </div>

      <div className="rounded border border-border bg-background/60 p-3 space-y-1">
        <div className="font-mono font-semibold text-emerald-400">
          Mode {modeDef.mode} (CPOL={modeDef.cpol}, CPHA={modeDef.cpha})
        </div>
        <div className="text-muted-foreground leading-relaxed">{modeDef.summary}</div>
      </div>

      <div className="grid grid-cols-2 gap-2 font-mono">
        <div className="rounded border border-border bg-background/50 p-2.5">
          <div className="text-[11px] text-muted-foreground">MOSI Bytes</div>
          <div className="text-sky-300 font-semibold mt-0.5">
            {(moduleState?.mosiBytes ?? [])
              .map((b) => `0x${b.toString(16).toUpperCase().padStart(2, '0')}`)
              .join(' ') || '—'}
          </div>
        </div>
        <div className="rounded border border-border bg-background/50 p-2.5">
          <div className="text-[11px] text-muted-foreground">MISO Reply (Sim)</div>
          <div className="text-amber-300 font-semibold mt-0.5">
            {(moduleState?.misoBytes ?? [])
              .map((b) => `0x${b.toString(16).toUpperCase().padStart(2, '0')}`)
              .join(' ') || '—'}
          </div>
        </div>
      </div>

      {selectedCycle && (
        <div className="rounded border border-border bg-background/50 p-3 space-y-1 font-mono text-[11px]">
          <div className="text-muted-foreground">
            Selected Cycle #{selectedCycle.cycleIndex} (Byte {selectedCycle.byteIndex}, Bit{' '}
            {selectedCycle.bitInByte})
          </div>
          <div className="text-foreground">
            Sample Edge: {selectedCycle.sampleEdge} · MOSI={selectedCycle.mosiBit} · MISO=
            {selectedCycle.misoBit}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <ElectronicsStudioShell
      lab={labMeta}
      deviceId={deviceId}
      seed={seed}
      compatibility={compatibility}
      sessionSnapshot={sessionSnapshot}
      moduleState={moduleState}
      gpioPins={gpioPins}
      logs={sessionLogs}
      lastError={lastError}
      primaryActionLabel="Execute SPI Transfer"
      onPrimaryAction={() =>
        void runAction(
          'transfer',
          { mosiHexInput: moduleState?.mosiHexInput ?? '9F 01' },
          `Executed SPI Mode ${mode} transfer`,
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
      mainWorkspace={mainWorkspace}
      inspectorPanel={inspectorPanel}
    />
  );
}
