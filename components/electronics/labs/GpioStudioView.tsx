'use client';

import React, { useMemo } from 'react';
import { Lightbulb, MousePointerClick, RotateCcw, ShieldCheck, ToggleRight } from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import type { GpioStudioState } from '@/core/simulation/modules/electronics/GpioStudioModule';
import { getPinoutReferenceForDevice } from '@/core/electronics/pinouts';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function GpioStudioView() {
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
  } = useElectronicsLabSession<GpioStudioState>('gpio');

  const pinoutRef = useMemo(() => getPinoutReferenceForDevice(deviceId), [deviceId]);
  const selectedPinId = moduleState?.selectedPinId ?? 'PA7';
  const selectedPinRuntime = gpioPins[selectedPinId];
  const selectedPinRef = useMemo(
    () => pinoutRef.pins.find((p) => p.pinId === selectedPinId) ?? pinoutRef.pins[0],
    [pinoutRef.pins, selectedPinId],
  );

  const ledPinId = moduleState?.ledPinId ?? null;
  const ledPinRuntime = ledPinId ? gpioPins[ledPinId] : null;
  const ledLit =
    ledPinRuntime !== null &&
    ledPinRuntime !== undefined &&
    ledPinRuntime.mode === 'output' &&
    ledPinRuntime.level === 'HIGH';

  const mainWorkspace = (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div>
            <h2 className="font-display text-sm font-semibold text-foreground">
              {pinoutRef.headerTitle}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">{pinoutRef.disclaimer}</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!compatibility?.compatible}
            onClick={() => void runAction('reset-gpio', {}, 'Reset VirtualGPIO pin states')}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Pins</span>
          </Button>
        </div>

        {/* Pin Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {pinoutRef.pins.map((refPin) => {
            const live = gpioPins[refPin.pinId];
            const isSelected = refPin.pinId === selectedPinId;
            const isFixed = refPin.supportedModes.includes('fixed');
            const isLedAttached = ledPinId === refPin.pinId;

            return (
              <button
                key={refPin.pinId}
                type="button"
                disabled={!compatibility?.compatible}
                onClick={() => void runAction('select-pin', { pinId: refPin.pinId })}
                className={cn(
                  'rounded-md border p-2.5 text-left text-xs transition-colors cursor-pointer disabled:opacity-60',
                  isSelected
                    ? 'border-primary bg-primary/15'
                    : 'border-border bg-background/60 hover:border-slate-600',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono font-semibold text-foreground">
                    #{refPin.pinNumber} {refPin.pinId}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-[10px] px-1.5 py-0.5 rounded',
                      live?.level === 'HIGH'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-300',
                    )}
                  >
                    {live?.level ?? 'N/A'}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                  {refPin.label}
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                  <span>{isFixed ? 'FIXED' : live?.mode?.toUpperCase() ?? 'INPUT'}</span>
                  {isLedAttached && <span className="text-amber-300">LED</span>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Virtual Studio LED + External Button Test Rig */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">Virtual Studio LED Load</span>
            <Lightbulb
              className={cn(
                'h-5 w-5 transition-colors',
                ledLit ? 'text-emerald-400 fill-emerald-400/30' : 'text-muted-foreground',
              )}
            />
          </div>
          <p className="text-muted-foreground">
            {ledPinId
              ? `Attached to ${ledPinId} (${ledPinRuntime?.mode ?? 'input'} · ${ledPinRuntime?.level ?? 'LOW'}). Status: ${ledLit ? 'LIT (3.3V driven)' : 'OFF'}.`
              : 'Attach the virtual LED to an output pin (e.g., PA7) to visualize digital output switching.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!compatibility?.compatible || selectedPinRuntime?.mode === 'fixed'}
              onClick={() =>
                void runAction(
                  'attach-led',
                  { pinId: ledPinId === selectedPinId ? null : selectedPinId },
                  ledPinId === selectedPinId
                    ? `Detached LED from ${selectedPinId}`
                    : `Attached Virtual LED to ${selectedPinId}`,
                )
              }
            >
              <span>
                {ledPinId === selectedPinId
                  ? `Detach LED from ${selectedPinId}`
                  : `Attach LED to ${selectedPinId}`}
              </span>
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">External Input Button Rig</span>
            <MousePointerClick className="h-4 w-4 text-sky-400" />
          </div>
          <p className="text-muted-foreground">
            Applies a synthetic external 3.3V pull-up / button level to a GPIO pin configured in{' '}
            <code className="font-mono text-foreground">input</code> mode.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!compatibility?.compatible}
              onClick={() =>
                void runAction(
                  'simulate-external-button',
                  { pinId: selectedPinId, high: true },
                  `Simulated external button HIGH on ${selectedPinId}`,
                )
              }
            >
              Simulate External Button HIGH
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!compatibility?.compatible}
              onClick={() =>
                void runAction(
                  'simulate-external-button',
                  { pinId: selectedPinId, high: false },
                  `Released external button LOW on ${selectedPinId}`,
                )
              }
            >
              Release LOW
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  const inspectorPanel = (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="font-medium text-foreground">Selected Pin Control</span>
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        </div>

        {selectedPinRef && (
          <div className="space-y-3">
            <div>
              <div className="font-mono text-sm font-semibold text-foreground">
                Pin #{selectedPinRef.pinNumber} · {selectedPinRef.label}
              </div>
              <div className="text-muted-foreground mt-1 leading-relaxed">
                {selectedPinRef.educationalDescription}
              </div>
              <div className="mt-2 font-mono text-[11px] text-muted-foreground">
                Rating: {selectedPinRef.voltageRating}
              </div>
            </div>

            {selectedPinRuntime && (
              <div className="rounded border border-border bg-background/60 p-3 space-y-2.5">
                <div className="flex items-center justify-between font-mono">
                  <span>Mode: {selectedPinRuntime.mode.toUpperCase()}</span>
                  <span className="text-emerald-400">Level: {selectedPinRuntime.level}</span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={selectedPinRuntime.mode === 'input' ? 'default' : 'outline'}
                    onClick={() =>
                      void runAction(
                        'set-mode',
                        { pinId: selectedPinId, mode: 'input' },
                        `Set ${selectedPinId} mode -> INPUT`,
                      )
                    }
                  >
                    Set INPUT
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={selectedPinRuntime.mode === 'output' ? 'default' : 'outline'}
                    onClick={() =>
                      void runAction(
                        'set-mode',
                        { pinId: selectedPinId, mode: 'output' },
                        `Set ${selectedPinId} mode -> OUTPUT`,
                      )
                    }
                  >
                    Set OUTPUT
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void runAction(
                        'write-level',
                        { pinId: selectedPinId, level: 'HIGH' },
                        `Wrote ${selectedPinId} = HIGH`,
                      )
                    }
                  >
                    Drive HIGH
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void runAction(
                        'write-level',
                        { pinId: selectedPinId, level: 'LOW' },
                        `Wrote ${selectedPinId} = LOW`,
                      )
                    }
                  >
                    Drive LOW
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      void runAction(
                        'toggle-pin',
                        { pinId: selectedPinId },
                        `Toggled ${selectedPinId}`,
                      )
                    }
                  >
                    <ToggleRight className="h-3.5 w-3.5" />
                    <span>Toggle</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* GPIO Event Log */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-2 text-xs">
        <div className="font-medium text-foreground">
          VirtualGPIO Transition Log ({moduleState?.eventLog.length ?? 0})
        </div>
        <div className="divide-y divide-border max-h-48 overflow-y-auto font-mono text-[11px]">
          {(moduleState?.eventLog ?? []).length === 0 ? (
            <div className="py-3 text-muted-foreground">No transitions recorded yet.</div>
          ) : (
            (moduleState?.eventLog ?? []).map((item) => (
              <div key={item.id} className="py-1.5 text-muted-foreground">
                <span className="text-emerald-400">[{item.pinId}]</span> {item.detail}
              </div>
            ))
          )}
        </div>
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
      primaryActionLabel="Toggle Selected Pin"
      onPrimaryAction={() =>
        void runAction('toggle-pin', { pinId: selectedPinId }, `Toggled ${selectedPinId}`)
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
