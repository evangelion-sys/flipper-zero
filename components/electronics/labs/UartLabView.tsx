'use client';

import React from 'react';
import { AlertTriangle, Send } from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import type { UartLabState } from '@/core/simulation/modules/electronics/UartLabModule';
import { UART_BAUD_PRESETS } from '@/core/electronics/serialProtocols';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function UartLabView() {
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
  } = useElectronicsLabSession<UartLabState>('uart');

  const txCfg = moduleState?.txConfig ?? { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 };
  const rxCfg = moduleState?.rxConfig ?? { baudRate: 115200, dataBits: 8, parity: 'none', stopBits: 1 };
  const firstFrame = moduleState?.frames[0];
  const selectedSlot =
    firstFrame?.bits[moduleState?.selectedBitSlotIndex ?? 0] ?? firstFrame?.bits[0] ?? null;

  const warningsBanner =
    moduleState?.configMismatchSummary ? (
      <div
        role="status"
        className="rounded-md border border-amber-500/50 bg-amber-950/25 px-3 py-2 text-xs text-amber-200 flex items-center gap-2"
      >
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
        <span>{moduleState.configMismatchSummary}</span>
      </div>
    ) : null;

  const mainWorkspace = (
    <div className="space-y-4">
      {/* Dual TX / RX Configuration & Message Input */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4 text-xs">
        <div className="grid sm:grid-cols-2 gap-4">
          {/* TX Endpoint */}
          <div className="rounded-md border border-border bg-background/50 p-3 space-y-2.5">
            <div className="font-mono font-semibold text-emerald-400">TX Transmitter (PB6)</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-muted-foreground">Baud (bps)</span>
                <select
                  aria-label="TX Baud Rate"
                  value={txCfg.baudRate}
                  onChange={(e) =>
                    void runAction('configure', { txBaudRate: Number(e.target.value) })
                  }
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  {UART_BAUD_PRESETS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground">Data Bits</span>
                <select
                  aria-label="TX Data Bits"
                  value={txCfg.dataBits}
                  onChange={(e) =>
                    void runAction('configure', { txDataBits: Number(e.target.value) })
                  }
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  <option value={8}>8 bits</option>
                  <option value={7}>7 bits</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground">Parity</span>
                <select
                  aria-label="TX Parity"
                  value={txCfg.parity}
                  onChange={(e) => void runAction('configure', { txParity: e.target.value })}
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  <option value="none">None</option>
                  <option value="even">Even</option>
                  <option value="odd">Odd</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground">Stop Bits</span>
                <select
                  aria-label="TX Stop Bits"
                  value={txCfg.stopBits}
                  onChange={(e) =>
                    void runAction('configure', { txStopBits: Number(e.target.value) })
                  }
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  <option value={1}>1 Stop</option>
                  <option value={2}>2 Stop</option>
                </select>
              </label>
            </div>
          </div>

          {/* RX Endpoint */}
          <div className="rounded-md border border-border bg-background/50 p-3 space-y-2.5">
            <div className="font-mono font-semibold text-sky-400">RX Receiver (PB7)</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-muted-foreground">Baud (bps)</span>
                <select
                  aria-label="RX Baud Rate"
                  value={rxCfg.baudRate}
                  onChange={(e) =>
                    void runAction('configure', { rxBaudRate: Number(e.target.value) })
                  }
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  {UART_BAUD_PRESETS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground">Data Bits</span>
                <select
                  aria-label="RX Data Bits"
                  value={rxCfg.dataBits}
                  onChange={(e) =>
                    void runAction('configure', { rxDataBits: Number(e.target.value) })
                  }
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  <option value={8}>8 bits</option>
                  <option value={7}>7 bits</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground">Parity</span>
                <select
                  aria-label="RX Parity"
                  value={rxCfg.parity}
                  onChange={(e) => void runAction('configure', { rxParity: e.target.value })}
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  <option value="none">None</option>
                  <option value="even">Even</option>
                  <option value="odd">Odd</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground">Stop Bits</span>
                <select
                  aria-label="RX Stop Bits"
                  value={rxCfg.stopBits}
                  onChange={(e) =>
                    void runAction('configure', { rxStopBits: Number(e.target.value) })
                  }
                  className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
                >
                  <option value={1}>1 Stop</option>
                  <option value={2}>2 Stop</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {/* Message Payload Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <label htmlFor="uart-msg-input" className="font-mono text-muted-foreground">
            ASCII Payload:
          </label>
          <input
            id="uart-msg-input"
            type="text"
            maxLength={16}
            value={moduleState?.messageText ?? 'FLIPPER'}
            onChange={(e) => void runAction('configure', { messageText: e.target.value })}
            className="h-9 flex-1 min-w-[160px] rounded border border-border bg-background px-3 font-mono text-foreground"
          />
          <Button
            type="button"
            size="sm"
            disabled={!compatibility?.compatible}
            onClick={() =>
              void runAction(
                'transmit',
                { messageText: moduleState?.messageText ?? 'FLIPPER' },
                `Transmitted UART "${moduleState?.messageText ?? 'FLIPPER'}" @ ${txCfg.baudRate} bps`,
              )
            }
          >
            <Send className="h-3.5 w-3.5" />
            <span>Transmit UART Frame</span>
          </Button>
        </div>
      </div>

      {/* Clickable Bit-Slot Frame Inspector (Byte #0) */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
          <span className="font-medium text-foreground">
            UART Frame Bit Breakdown — Byte 0:{' '}
            <code className="font-mono text-emerald-400">
              {firstFrame ? `'${firstFrame.char}' (${firstFrame.byteHex})` : '—'}
            </code>
          </span>
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            Bit Time: {moduleState?.bitDurationUs ?? 8.68} µs
          </span>
        </div>

        {firstFrame && (
          <div className="flex flex-wrap gap-1.5">
            {firstFrame.bits.map((slot) => {
              const active = slot.index === (moduleState?.selectedBitSlotIndex ?? 0);
              return (
                <button
                  key={slot.index}
                  type="button"
                  onClick={() => void runAction('select-slot', { slotIndex: slot.index })}
                  className={cn(
                    'rounded border px-2.5 py-2 font-mono text-center transition-colors cursor-pointer min-w-[64px]',
                    active
                      ? 'border-primary bg-primary/15 text-foreground'
                      : slot.role === 'start'
                        ? 'border-amber-500/40 bg-amber-950/20 text-amber-200'
                        : slot.role === 'stop'
                          ? 'border-sky-500/40 bg-sky-950/20 text-sky-200'
                          : slot.role === 'parity'
                            ? 'border-violet-500/40 bg-violet-950/20 text-violet-200'
                            : 'border-border bg-background/60 text-foreground',
                  )}
                >
                  <div className="text-[10px] opacity-80">{slot.role.toUpperCase()}</div>
                  <div className="text-sm font-semibold tabular-nums mt-0.5">{slot.level}</div>
                  <div className="text-[10px] text-muted-foreground">{slot.label}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const inspectorPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
      <div className="font-medium text-foreground border-b border-border pb-2">
        Receiver Decode &amp; Slot Inspector
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded border border-border bg-background/60 p-2.5">
          <div className="text-muted-foreground">Decoded Text</div>
          <div className="font-mono text-sm font-semibold text-emerald-400 mt-0.5 break-all">
            {moduleState?.rxDecodedText ?? '—'}
          </div>
        </div>
        <div className="rounded border border-border bg-background/60 p-2.5">
          <div className="text-muted-foreground">Error Counters</div>
          <div
            className={cn(
              'font-mono text-sm font-semibold tabular-nums mt-0.5',
              (moduleState?.framingErrorCount ?? 0) + (moduleState?.parityErrorCount ?? 0) > 0
                ? 'text-amber-400'
                : 'text-foreground',
            )}
          >
            {moduleState?.framingErrorCount ?? 0} frame / {moduleState?.parityErrorCount ?? 0} par
          </div>
        </div>
      </div>

      {selectedSlot && (
        <div className="rounded border border-border bg-background/50 p-3 space-y-1">
          <div className="font-mono text-[11px] uppercase text-muted-foreground">
            Selected Bit Slot #{selectedSlot.index}
          </div>
          <div className="font-mono text-foreground font-semibold">{selectedSlot.label}</div>
          <div className="text-muted-foreground">
            {selectedSlot.role === 'start'
              ? 'Start bit always pulls line LOW (0) from idle HIGH to synchronize receiver sampling.'
              : selectedSlot.role === 'stop'
                ? 'Stop bit must remain HIGH (1); sampling LOW here triggers a UART Framing Error.'
                : selectedSlot.role === 'parity'
                  ? 'Parity bit checks single-bit errors across D0..Dn.'
                  : 'UART serial transmits data LSB-first (D0 before D7).'}
          </div>
        </div>
      )}

      <div className="pt-1 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            void runAction(
              'configure',
              {
                txBaudRate: 115200,
                rxBaudRate: 9600,
              },
              'Configured baud mismatch demo (115200 vs 9600)',
            )
          }
        >
          Demo Baud Mismatch
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            void runAction('configure', {
              txBaudRate: 115200,
              rxBaudRate: 115200,
              txDataBits: 8,
              rxDataBits: 8,
              txParity: 'none',
              rxParity: 'none',
              txStopBits: 1,
              rxStopBits: 1,
            })
          }
        >
          Reset 115200 8N1
        </Button>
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
      primaryActionLabel="Transmit UART"
      onPrimaryAction={() =>
        void runAction(
          'transmit',
          { messageText: moduleState?.messageText ?? 'FLIPPER' },
          `Transmitted UART "${moduleState?.messageText ?? 'FLIPPER'}"`,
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
      warningsBanner={warningsBanner}
    />
  );
}
