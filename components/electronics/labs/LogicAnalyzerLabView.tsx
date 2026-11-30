'use client';

import React, { useMemo } from 'react';
import { Pause, Play, Radio, RotateCcw, Square, Trash2 } from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import { LogicAnalyzerViewCore } from '@/components/electronics/shared/LogicAnalyzerViewCore';
import type {
  LogicAnalyzerState,
  LogicDecoderMode,
} from '@/core/simulation/modules/electronics/LogicAnalyzerModule';
import type { SpiMode } from '@/core/electronics/serialProtocols';
import { useLogicStreamStore } from '@/stores/useLogicStreamStore';
import { Button } from '@/components/ui/button';

export default function LogicAnalyzerLabView() {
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
  } = useElectronicsLabSession<LogicAnalyzerState>('logic-analyzer');

  const liveChannels = useLogicStreamStore((s) => s.channels);
  const liveFrameCount = useLogicStreamStore((s) => s.frameCount);
  const liveSummary = useLogicStreamStore((s) => s.summary);
  const liveSampleRateHz = useLogicStreamStore((s) => s.sampleRateHz);
  const liveTimeStepUs = useLogicStreamStore((s) => s.timeStepUs);

  const channels = useMemo(() => moduleState?.channels ?? [], [moduleState?.channels]);
  const cursorIndex = moduleState?.cursorIndex ?? 0;

  const handleImportLiveStream = () => {
    if (liveFrameCount === 0) return;
    void runAction(
      'ingest-frame',
      {
        channels: liveChannels.map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
          samples: c.samples,
        })),
        summary: liveSummary,
        sampleRateHz: liveSampleRateHz,
        timeStepUs: liveTimeStepUs,
        append: false,
      },
      `Imported live engine capture (${liveSummary})`,
    );
  };

  const mainWorkspace = (
    <div className="space-y-4">
      {/* Capture Source & Decoder Bar */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="font-medium text-foreground">
            Signal Capture Sources &amp; Algorithmic Protocol Decoders
          </div>
          <span className="font-mono text-[11px] text-emerald-400">
            Status: {(moduleState?.captureStatus ?? 'idle').toUpperCase()} · Max 2,048 smpl/ch
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() =>
              void runAction('capture-source', { source: 'uart' }, 'Captured synthetic UART signal')
            }
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Capture Synthetic UART</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() =>
              void runAction('capture-source', { source: 'spi' }, 'Captured synthetic SPI burst')
            }
          >
            Capture Synthetic SPI
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() =>
              void runAction('capture-source', { source: 'i2c' }, 'Captured synthetic I²C frame')
            }
          >
            Capture Synthetic I²C
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              void runAction('capture-source', { source: 'gpio' }, 'Captured GPIO square wave')
            }
          >
            Capture GPIO Wave
          </Button>
          {liveFrameCount > 0 && (
            <Button type="button" size="sm" variant="outline" onClick={handleImportLiveStream}>
              Import Cross-Lab Stream ({liveFrameCount})
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
          <label htmlFor="la-decoder-select" className="font-mono text-muted-foreground">
            Protocol Decoder:
          </label>
          <select
            id="la-decoder-select"
            value={moduleState?.activeDecoder ?? 'none'}
            onChange={(e) =>
              void runAction(
                'decode-protocol',
                {
                  decoder: e.target.value as LogicDecoderMode,
                  spiMode: moduleState?.spiDecodeMode ?? 0,
                },
                `Ran ${e.target.value.toUpperCase()} decoder`,
              )
            }
            className="h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
          >
            <option value="none">Raw Digital Edges Only</option>
            <option value="uart">UART (8N1 Center Sampler)</option>
            <option value="spi">SPI (CPOL/CPHA Shift Decoder)</option>
            <option value="i2c">I²C (START/ADDR/ACK/STOP)</option>
          </select>

          {moduleState?.activeDecoder === 'spi' && (
            <select
              aria-label="SPI Decoder Mode"
              value={moduleState?.spiDecodeMode ?? 0}
              onChange={(e) =>
                void runAction('decode-protocol', {
                  decoder: 'spi',
                  spiMode: Number(e.target.value) as SpiMode,
                })
              }
              className="h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
            >
              <option value={0}>SPI Mode 0</option>
              <option value={1}>SPI Mode 1</option>
              <option value={2}>SPI Mode 2</option>
              <option value={3}>SPI Mode 3</option>
            </select>
          )}

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {moduleState?.captureStatus === 'paused' ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void runAction('resume-capture', {})}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Resume</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void runAction('pause-capture', {})}
              >
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void runAction('stop-capture', {})}
            >
              <Square className="h-3.5 w-3.5" />
              <span>Stop</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void runAction('clear-capture', {}, 'Cleared Logic Analyzer buffer')}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => void handleReset()}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          </div>
        </div>
      </div>

      <LogicAnalyzerViewCore
        title="Shared 4-Channel Logic Analyzer"
        sourceLabel={moduleState?.sourceLabel ?? 'Awaiting capture'}
        sampleRateHz={moduleState?.sampleRateHz ?? 460800}
        timeStepUs={moduleState?.timeStepUs ?? 2.17}
        channels={channels}
        edgeStats={moduleState?.edgeStats ?? {}}
        decodedItems={moduleState?.decodedItems ?? []}
        markers={moduleState?.markers ?? []}
        zoomLevel={moduleState?.zoomLevel ?? 1}
        panOffset={moduleState?.panOffset ?? 0}
        cursorIndex={cursorIndex}
        onToggleChannel={(channelId) => void runAction('toggle-channel', { channelId })}
        onSetZoom={(zoomLevel) => void runAction('set-view', { zoomLevel })}
        onSetPan={(panOffset) => void runAction('set-view', { panOffset })}
        onSetCursor={(idx) => void runAction('set-view', { cursorIndex: idx })}
      />
    </div>
  );

  const inspectorPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
      <div className="font-medium text-foreground border-b border-border pb-2">
        Cursor Sample &amp; Edge Counter Inspector
      </div>

      <div className="rounded border border-border bg-background/60 p-3 space-y-1 font-mono text-[11px]">
        <div className="text-muted-foreground">Cursor Sample #{cursorIndex}</div>
        <div className="text-foreground">
          Time: {Number((cursorIndex * (moduleState?.timeStepUs ?? 2.17)).toFixed(2))} µs
        </div>
      </div>

      <div className="space-y-2">
        {channels.map((ch) => {
          const stats = moduleState?.edgeStats?.[ch.id];
          const val = ch.samples[cursorIndex] ?? 0;
          return (
            <div
              key={ch.id}
              className="rounded border border-border bg-background/50 p-2.5 flex items-center justify-between font-mono text-[11px]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ch.color }}
                />
                <span className="text-foreground font-semibold">{ch.name}</span>
              </div>
              <div className="text-muted-foreground tabular-nums">
                val={val} · ↑{stats?.risingEdges ?? 0} ↓{stats?.fallingEdges ?? 0}
              </div>
            </div>
          );
        })}
      </div>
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
      primaryActionLabel="Capture UART Sample"
      onPrimaryAction={() =>
        void runAction('capture-source', { source: 'uart' }, 'Captured synthetic UART signal')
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
      hideBottomLogicDock
    />
  );
}
