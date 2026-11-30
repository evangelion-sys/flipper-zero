'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Radar, Send, Trash2 } from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import type { I2cLabState } from '@/core/simulation/modules/electronics/I2cLabModule';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function I2cLabView() {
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
  } = useElectronicsLabSession<I2cLabState>('i2c');

  const [newAddrHex, setNewAddrHex] = useState('0x29');
  const [customAddrInput, setCustomAddrInput] = useState('0x48');

  const peripherals = useMemo(
    () => moduleState?.registeredPeripherals ?? [],
    [moduleState?.registeredPeripherals],
  );
  const targetAddr = moduleState?.targetAddress7Bit ?? 0x48;
  const activeDev = useMemo(
    () => peripherals.find((p) => p.address7Bit === targetAddr) ?? null,
    [peripherals, targetAddr],
  );

  const handleAddPeripheral = () => {
    const parsed = Number.parseInt(newAddrHex.replace(/^0x/i, ''), 16);
    void runAction(
      'add-peripheral',
      { address7Bit: Number.isFinite(parsed) ? parsed : -1 },
      `Added virtual I²C slave ${newAddrHex}`,
    );
  };

  const mainWorkspace = (
    <div className="space-y-4">
      {/* Bus Scanner & Virtual Peripherals */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div>
            <div className="font-semibold text-sm text-foreground">
              Virtual I²C Peripheral Registry ({peripherals.length} attached)
            </div>
            <div className="text-muted-foreground">
              7-bit address scan (0x08–0x77). Reserved ranges 0x00–0x07 &amp; 0x78–0x7F rejected.
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={!compatibility?.compatible}
            onClick={() => void runAction('scan', {}, 'Scanned virtual I²C bus')}
          >
            <Radar className="h-3.5 w-3.5" />
            <span>Scan Virtual I²C Bus</span>
          </Button>
        </div>

        <div className="grid sm:grid-cols-2 gap-2">
          {peripherals.map((dev) => {
            const selected = dev.address7Bit === targetAddr;
            const discovered = (moduleState?.scannedAddresses ?? []).includes(dev.addressHex);
            return (
              <div
                key={dev.id}
                onClick={() => {
                  setCustomAddrInput(dev.addressHex);
                  void runAction('select-target', { address7Bit: dev.address7Bit });
                }}
                className={cn(
                  'rounded-md border p-3 flex items-start justify-between gap-2 cursor-pointer transition-colors',
                  selected
                    ? 'border-primary bg-primary/15'
                    : 'border-border bg-background/60 hover:border-slate-600',
                )}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 font-mono font-semibold text-foreground">
                    <span>{dev.addressHex}</span>
                    {discovered && (
                      <span className="text-[10px] text-emerald-400 font-normal">ACKed</span>
                    )}
                  </div>
                  <div className="text-foreground font-medium truncate">{dev.name}</div>
                  <div className="text-[11px] text-muted-foreground line-clamp-1">
                    {dev.modelSummary}
                  </div>
                </div>
                <button
                  type="button"
                  title={`Remove ${dev.addressHex}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    void runAction(
                      'remove-peripheral',
                      { address7Bit: dev.address7Bit },
                      `Detached virtual I²C device ${dev.addressHex}`,
                    );
                  }}
                  className="text-muted-foreground hover:text-red-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Add Peripheral Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border">
          <label htmlFor="i2c-add-addr" className="font-mono text-muted-foreground">
            Attach 7-bit Addr:
          </label>
          <input
            id="i2c-add-addr"
            type="text"
            value={newAddrHex}
            onChange={(e) => setNewAddrHex(e.target.value)}
            className="h-8 w-24 rounded border border-border bg-background px-2 font-mono text-foreground"
          />
          <Button type="button" size="sm" variant="outline" onClick={handleAddPeripheral}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Virtual Peripheral</span>
          </Button>
        </div>
      </div>

      {/* Transaction Builder */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="font-medium text-foreground border-b border-border pb-2">
          Master Read / Write Transaction Builder
        </div>
        <div className="grid sm:grid-cols-4 gap-2">
          <label className="space-y-1">
            <span className="text-muted-foreground">Target 7-bit Address</span>
            <input
              aria-label="Target 7-bit I2C Address"
              type="text"
              value={customAddrInput}
              onChange={(e) => {
                setCustomAddrInput(e.target.value);
                const parsed = Number.parseInt(e.target.value.replace(/^0x/i, ''), 16);
                if (Number.isFinite(parsed) && parsed >= 0x08 && parsed <= 0x77) {
                  void runAction('select-target', { address7Bit: parsed });
                }
              }}
              className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
            />
          </label>

          <label className="space-y-1">
            <span className="text-muted-foreground">Operation</span>
            <select
              aria-label="I2C Operation"
              value={moduleState?.operation ?? 'read'}
              onChange={(e) => void runAction('select-target', { operation: e.target.value })}
              className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
            >
              <option value="read">READ</option>
              <option value="write">WRITE</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-muted-foreground">Register Hex</span>
            {activeDev ? (
              <select
                aria-label="I2C Register"
                value={moduleState?.selectedRegisterHex ?? '0x00'}
                onChange={(e) => void runAction('select-target', { registerHex: e.target.value })}
                className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
              >
                {activeDev.registers.map((r) => (
                  <option key={r.regHex} value={r.regHex}>
                    {r.regHex} ({r.name})
                  </option>
                ))}
              </select>
            ) : (
              <input
                aria-label="I2C Register Hex"
                type="text"
                value={moduleState?.selectedRegisterHex ?? '0x00'}
                onChange={(e) => void runAction('select-target', { registerHex: e.target.value })}
                className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground"
              />
            )}
          </label>

          <label className="space-y-1">
            <span className="text-muted-foreground">Write Byte Hex</span>
            <input
              aria-label="I2C Write Byte"
              type="text"
              disabled={(moduleState?.operation ?? 'read') === 'read'}
              value={moduleState?.writeValueHex ?? '0xAA'}
              onChange={(e) => void runAction('select-target', { writeValueHex: e.target.value })}
              className="w-full h-8 rounded border border-border bg-background px-2 font-mono text-foreground disabled:opacity-50"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            type="button"
            size="sm"
            disabled={!compatibility?.compatible}
            onClick={() => {
              const parsed = Number.parseInt(customAddrInput.replace(/^0x/i, ''), 16);
              void runAction(
                'execute',
                {
                  address7Bit: Number.isFinite(parsed) ? parsed : targetAddr,
                  operation: moduleState?.operation ?? 'read',
                  registerHex: moduleState?.selectedRegisterHex ?? '0x00',
                  writeValueHex: moduleState?.writeValueHex ?? '0xAA',
                },
                `I²C ${(moduleState?.operation ?? 'read').toUpperCase()} ${customAddrInput}`,
              );
            }}
          >
            <Send className="h-3.5 w-3.5" />
            <span>Execute Transaction</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setCustomAddrInput('0x29');
              void runAction(
                'execute',
                { address7Bit: 0x29, operation: 'read', registerHex: '0x00' },
                'Demonstrated NACK on unassigned 0x29',
              );
            }}
          >
            Test Unassigned NACK (0x29)
          </Button>
        </div>
      </div>
    </div>
  );

  const lastRes = moduleState?.lastResult;

  const inspectorPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
      <div className="font-medium text-foreground border-b border-border pb-2">
        I²C Transaction Phase Timeline
      </div>
      {!lastRes ? (
        <div className="py-4 text-muted-foreground">
          Execute a READ or WRITE transaction to inspect START, Address+R/W, ACK/NACK, Data, and STOP phases.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 font-mono">
            <div className="rounded border border-border bg-background/50 p-2">
              <div className="text-[10px] text-muted-foreground">Result</div>
              <div
                className={cn(
                  'font-semibold',
                  lastRes.acknowledged ? 'text-emerald-400' : 'text-amber-400',
                )}
              >
                {lastRes.acknowledged ? 'ACK' : 'NACK'} · {lastRes.dataHex}
              </div>
            </div>
            <div className="rounded border border-border bg-background/50 p-2">
              <div className="text-[10px] text-muted-foreground">Target</div>
              <div className="text-foreground font-semibold">
                {lastRes.addressHex} ({lastRes.operation.toUpperCase()})
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            {lastRes.phases.map((ph) => (
              <div
                key={ph.step}
                className="rounded border border-border bg-background/60 p-2 space-y-0.5"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-foreground font-semibold">
                    {ph.step}. {ph.phase}
                  </span>
                  <span
                    className={cn(
                      ph.ack === 'ACK'
                        ? 'text-emerald-400'
                        : ph.ack === 'NACK'
                          ? 'text-amber-400'
                          : 'text-sky-400',
                    )}
                  >
                    {ph.ack}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground">{ph.detail}</div>
              </div>
            ))}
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
      primaryActionLabel="Execute I²C"
      onPrimaryAction={() =>
        void runAction(
          'execute',
          {
            address7Bit: targetAddr,
            operation: moduleState?.operation ?? 'read',
            registerHex: moduleState?.selectedRegisterHex ?? '0x00',
            writeValueHex: moduleState?.writeValueHex ?? '0xAA',
          },
          `I²C ${(moduleState?.operation ?? 'read').toUpperCase()} 0x${targetAddr.toString(16).toUpperCase()}`,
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
