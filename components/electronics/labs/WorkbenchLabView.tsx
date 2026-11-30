'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Plus,
  RotateCw,
  Trash2,
  Unplug,
  Zap,
  Eraser,
} from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import type { ElectronicsWorkbenchState } from '@/core/simulation/modules/electronics/ElectronicsWorkbenchModule';
import {
  getComponentCatalogItem,
  getEffectiveResistanceOhms,
  WORKBENCH_COMPONENT_CATALOG,
} from '@/core/electronics/workbenchSolver';
import type {
  DigitalIcKind,
  LogicGateKind,
  StarterCircuitId,
  WorkbenchComponent,
} from '@/core/electronics/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const STARTER_PRESETS: ReadonlyArray<{ id: StarterCircuitId; label: string }> = [
  { id: 'led-basic', label: '1. LED + Resistor' },
  { id: 'button-led', label: '2. Button + LED' },
  { id: 'switch-circuit', label: '3. Switch + Pot + Buzzer' },
  { id: 'logic-gate', label: '4. AND Logic Gate' },
  { id: 'gpio-led', label: '5. GPIO PA7 LED' },
];

export default function WorkbenchLabView() {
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
  } = useElectronicsLabSession<ElectronicsWorkbenchState>('workbench');

  const [pendingWirePin, setPendingWirePin] = useState<{
    componentId: string;
    pinId: string;
    label: string;
  } | null>(null);

  const components = useMemo(
    () => moduleState?.components ?? [],
    [moduleState?.components],
  );
  const wires = useMemo(() => moduleState?.wires ?? [], [moduleState?.wires]);
  const evaluation = moduleState?.evaluation;
  const selectedComp = useMemo(
    () => components.find((c) => c.id === moduleState?.selectedComponentId) ?? null,
    [components, moduleState?.selectedComponentId],
  );

  const handlePinClick = (comp: WorkbenchComponent, pinId: string, pinLabel: string) => {
    if (!pendingWirePin) {
      setPendingWirePin({ componentId: comp.id, pinId, label: `${comp.label}:${pinLabel}` });
      return;
    }
    if (pendingWirePin.componentId === comp.id && pendingWirePin.pinId === pinId) {
      setPendingWirePin(null);
      return;
    }
    void runAction(
      'connect-wire',
      {
        fromComponentId: pendingWirePin.componentId,
        fromPinId: pendingWirePin.pinId,
        toComponentId: comp.id,
        toPinId: pinId,
        color: '#38bdf8',
      },
      `Wired ${pendingWirePin.label} -> ${comp.label}:${pinLabel}`,
    );
    setPendingWirePin(null);
  };

  const getPinPosition = (comp: WorkbenchComponent, pinId: string): { x: number; y: number } => {
    const cat = getComponentCatalogItem(comp.type);
    const pin = cat.pins.find((p) => p.id === pinId) ?? cat.pins[0];
    if (!pin) return { x: comp.x + 40, y: comp.y + 24 };
    return { x: comp.x + pin.dx, y: comp.y + pin.dy };
  };

  const warningsBanner =
    evaluation && evaluation.warnings.length > 0 ? (
      <div className="space-y-1.5">
        {evaluation.warnings.map((w) => (
          <div
            key={w.id}
            role="status"
            className={cn(
              'rounded-md border px-3 py-2 text-xs flex items-center gap-2',
              w.severity === 'error'
                ? 'border-red-500/50 bg-red-950/30 text-red-200'
                : w.severity === 'warn'
                  ? 'border-amber-500/50 bg-amber-950/25 text-amber-200'
                  : 'border-sky-500/40 bg-sky-950/20 text-sky-200',
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span className="font-mono text-[11px] font-semibold">[{w.code}]</span>
            <span>{w.message}</span>
          </div>
        ))}
      </div>
    ) : null;

  const sidebarExtra = (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-3 space-y-2">
        <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          Starter Circuits
        </div>
        <div className="space-y-1">
          {STARTER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setPendingWirePin(null);
                void runAction(
                  'load-starter',
                  { presetId: preset.id },
                  `Loaded starter ${preset.label}`,
                );
              }}
              className={cn(
                'w-full rounded border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer',
                moduleState?.presetId === preset.id
                  ? 'border-primary bg-primary/15 text-foreground font-medium'
                  : 'border-border bg-background/50 text-muted-foreground hover:text-foreground',
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-3 space-y-2">
        <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          Component Catalog ({WORKBENCH_COMPONENT_CATALOG.length})
        </div>
        <div className="grid grid-cols-1 gap-1 max-h-72 overflow-y-auto pr-0.5">
          {WORKBENCH_COMPONENT_CATALOG.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() =>
                void runAction(
                  'add-component',
                  { type: item.type },
                  `Added ${item.name} to workbench`,
                )
              }
              className="w-full rounded border border-border bg-background/60 px-2.5 py-1.5 text-left text-xs text-foreground hover:border-primary/60 flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="truncate">{item.name}</span>
              <Plus className="h-3 w-3 text-emerald-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const mainWorkspace = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <div className="space-y-0.5">
          <div className="text-sm font-semibold text-foreground">
            {moduleState?.circuitTitle ?? 'Electronics Workbench Canvas'}
          </div>
          <div className="font-mono text-[11px] text-muted-foreground">
            {pendingWirePin
              ? `Wiring from ${pendingWirePin.label} — click a destination pin to connect (or click same pin to cancel)`
              : 'Click any component to inspect, press/toggle switches inline, or click two pin dots to wire.'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void runAction('evaluate', {}, 'Re-evaluated workbench circuit')}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Evaluate</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setPendingWirePin(null);
              void runAction('clear-workspace', {}, 'Cleared workbench canvas');
            }}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Clear</span>
          </Button>
        </div>
      </div>

      {/* Interactive SVG + HTML Pin Canvas */}
      <div className="relative w-full overflow-x-auto rounded-md border border-border bg-slate-950/80 lab-grid-surface">
        <div className="relative min-w-[580px] h-[320px]">
          {/* Wires SVG layer */}
          <svg
            viewBox="0 0 600 320"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {wires.map((w) => {
              const fromComp = components.find((c) => c.id === w.fromComponentId);
              const toComp = components.find((c) => c.id === w.toComponentId);
              if (!fromComp || !toComp) return null;
              const p1 = getPinPosition(fromComp, w.fromPinId);
              const p2 = getPinPosition(toComp, w.toPinId);
              const midX = (p1.x + p2.x) / 2;
              return (
                <path
                  key={w.id}
                  d={`M ${p1.x} ${p1.y} C ${midX} ${p1.y}, ${midX} ${p2.y}, ${p2.x} ${p2.y}`}
                  fill="none"
                  stroke={evaluation?.shortDetected ? '#ef4444' : w.color}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  opacity={0.9}
                />
              );
            })}
          </svg>

          {/* Components Layer */}
          {components.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground font-mono">
              Canvas empty. Add components from the catalog or load a Starter Circuit.
            </div>
          ) : (
            components.map((comp) => {
              const cat = getComponentCatalogItem(comp.type);
              const runtime = evaluation?.componentStates[comp.id];
              const isSelected = comp.id === selectedComp?.id;
              const isLitLed = comp.type === 'led' && runtime?.active;
              const boxW = comp.type === 'breadboard' ? 112 : 94;
              const boxH = comp.type === 'logic-gate' ? 58 : 52;

              return (
                <div
                  key={comp.id}
                  style={{ left: `${comp.x}px`, top: `${comp.y}px`, width: `${boxW}px`, height: `${boxH}px` }}
                  onClick={() => void runAction('select-component', { id: comp.id })}
                  className={cn(
                    'absolute rounded-md border px-2 py-1.5 text-[10px] transition-shadow cursor-pointer select-none',
                    isSelected
                      ? 'border-primary bg-slate-900 shadow-md shadow-emerald-500/10'
                      : 'border-slate-700 bg-slate-900/95 hover:border-slate-500',
                    isLitLed && 'ring-2 ring-emerald-400/70 bg-emerald-950/60',
                    comp.type === 'buzzer' && runtime?.active && 'ring-2 ring-amber-400/70',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-semibold text-foreground truncate">
                      {comp.label}
                    </span>
                    {comp.type === 'led' && (
                      <span
                        className={cn(
                          'h-2.5 w-2.5 rounded-full shrink-0',
                          runtime?.active
                            ? comp.ledColor === 'amber'
                              ? 'bg-amber-400 shadow-sm shadow-amber-400'
                              : comp.ledColor === 'red'
                                ? 'bg-red-400 shadow-sm shadow-red-400'
                                : 'bg-emerald-400 shadow-sm shadow-emerald-400'
                            : 'bg-slate-700',
                        )}
                      />
                    )}
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-1 font-mono text-[9px] text-muted-foreground">
                    {comp.type === 'resistor' || comp.type === 'potentiometer' ? (
                      <span>{getEffectiveResistanceOhms(comp)} Ω</span>
                    ) : comp.type === 'push-button' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void runAction(
                            'toggle-component',
                            { id: comp.id },
                            `Toggled ${comp.label}`,
                          );
                        }}
                        className={cn(
                          'rounded px-1.5 py-0.5 font-mono text-[9px] cursor-pointer',
                          comp.pressed
                            ? 'bg-emerald-500 text-slate-950 font-semibold'
                            : 'bg-slate-800 text-slate-200 border border-slate-600',
                        )}
                      >
                        {comp.pressed ? 'PRESSED' : 'PRESS'}
                      </button>
                    ) : comp.type === 'switch' ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void runAction(
                            'toggle-component',
                            { id: comp.id },
                            `Switched ${comp.label}`,
                          );
                        }}
                        className={cn(
                          'rounded px-1.5 py-0.5 font-mono text-[9px] cursor-pointer',
                          comp.closed
                            ? 'bg-sky-400 text-slate-950 font-semibold'
                            : 'bg-slate-800 text-slate-200 border border-slate-600',
                        )}
                      >
                        {comp.closed ? 'CLOSED' : 'OPEN'}
                      </button>
                    ) : comp.type === 'logic-gate' ? (
                      <span>
                        {comp.gateKind ?? 'AND'} Y={runtime?.level === 'HIGH' ? '1' : '0'}
                      </span>
                    ) : comp.type === 'digital-ic' ? (
                      <span>{comp.icKind ?? 'INVERTER'}</span>
                    ) : comp.type === 'power-source' ? (
                      <span>{comp.gpioPinId ? `GPIO ${comp.gpioPinId}` : `${comp.voltageVolts ?? 3.3}V`}</span>
                    ) : (
                      <span>{runtime?.active ? 'ACTIVE' : cat.category.toUpperCase()}</span>
                    )}
                  </div>

                  {/* Interactive Pin Terminals */}
                  {cat.pins.map((pin) => {
                    const isPending =
                      pendingWirePin?.componentId === comp.id && pendingWirePin.pinId === pin.id;
                    const pLevel = evaluation?.pinLevels[`${comp.id}:${pin.id}`] ?? 'FLOAT';
                    return (
                      <button
                        key={pin.id}
                        type="button"
                        title={`${comp.label} · Pin ${pin.label} (${pLevel}) — click to wire`}
                        aria-label={`Pin ${pin.label} on ${comp.label}`}
                        style={{ left: `${pin.dx - 6}px`, top: `${pin.dy - 6}px` }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePinClick(comp, pin.id, pin.label);
                        }}
                        className={cn(
                          'absolute h-3 w-3 rounded-full border transition-transform hover:scale-125 cursor-crosshair',
                          isPending
                            ? 'border-white bg-amber-400 scale-125'
                            : pLevel === 'HIGH'
                              ? 'border-emerald-200 bg-emerald-400'
                              : pLevel === 'LOW'
                                ? 'border-slate-300 bg-slate-500'
                                : 'border-sky-300 bg-slate-950',
                        )}
                      />
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Live Electrical Metrics Strip */}
      {evaluation && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded border border-border bg-background/50 p-2.5">
            <div className="text-muted-foreground">Supply Rail</div>
            <div className="font-mono font-semibold text-foreground mt-0.5">
              {evaluation.powerPresent ? 'ENERGIZED' : 'UNPOWERED'}
            </div>
          </div>
          <div className="rounded border border-border bg-background/50 p-2.5">
            <div className="text-muted-foreground">Lit LEDs</div>
            <div className="font-mono font-semibold text-emerald-400 tabular-nums mt-0.5">
              {evaluation.ledLitCount} active
            </div>
          </div>
          <div className="rounded border border-border bg-background/50 p-2.5">
            <div className="text-muted-foreground">Total Current (Est.)</div>
            <div className="font-mono font-semibold text-foreground tabular-nums mt-0.5">
              {evaluation.totalEstimatedMa} mA
            </div>
          </div>
          <div className="rounded border border-border bg-background/50 p-2.5">
            <div className="text-muted-foreground">Diagnostics</div>
            <div
              className={cn(
                'font-mono font-semibold tabular-nums mt-0.5',
                evaluation.shortDetected ? 'text-red-400' : 'text-foreground',
              )}
            >
              {evaluation.warnings.length} flag(s)
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const inspectorPanel = (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="font-medium text-foreground">Component Inspector</span>
          {selectedComp && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void runAction('rotate-component', { id: selectedComp.id })}
                title="Rotate 90°"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  void runAction(
                    'delete-component',
                    { id: selectedComp.id },
                    `Removed ${selectedComp.label}`,
                  )
                }
                title="Delete component"
              >
                <Trash2 className="h-3.5 w-3.5 text-red-400" />
              </Button>
            </div>
          )}
        </div>

        {!selectedComp ? (
          <div className="py-4 text-muted-foreground">
            Select any component on the canvas to inspect parameters, electrical status, and GPIO bindings.
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="font-mono text-sm font-semibold text-foreground">
                {selectedComp.label}
              </div>
              <div className="font-mono text-[11px] text-muted-foreground">
                Type: {selectedComp.type} · Pos ({selectedComp.x}, {selectedComp.y}) · Rot{' '}
                {selectedComp.rotation}°
              </div>
              <div className="mt-1.5 rounded border border-border bg-background/50 p-2 text-muted-foreground">
                {evaluation?.componentStates[selectedComp.id]?.note ?? 'Evaluated'}
              </div>
            </div>

            {/* Position nudge controls */}
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: 'Left', dx: -20, dy: 0 },
                { label: 'Right', dx: 20, dy: 0 },
                { label: 'Up', dx: 0, dy: -20 },
                { label: 'Down', dx: 0, dy: 20 },
              ].map((n) => (
                <Button
                  key={n.label}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void runAction('move-component', {
                      id: selectedComp.id,
                      x: selectedComp.x + n.dx,
                      y: selectedComp.y + n.dy,
                    })
                  }
                >
                  {n.label}
                </Button>
              ))}
            </div>

            {selectedComp.type === 'resistor' && (
              <div className="space-y-1.5">
                <label className="flex justify-between font-mono text-[11px] text-muted-foreground">
                  <span>Resistance (Ohms)</span>
                  <span className="text-foreground tabular-nums">
                    {selectedComp.resistanceOhms ?? 220} Ω
                  </span>
                </label>
                <input
                  type="range"
                  aria-label="Resistor ohms"
                  min={47}
                  max={2200}
                  step={10}
                  value={selectedComp.resistanceOhms ?? 220}
                  onChange={(e) =>
                    void runAction('update-component', {
                      id: selectedComp.id,
                      resistanceOhms: Number(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>
            )}

            {selectedComp.type === 'potentiometer' && (
              <div className="space-y-1.5">
                <label className="flex justify-between font-mono text-[11px] text-muted-foreground">
                  <span>Wiper Position (%)</span>
                  <span className="text-foreground tabular-nums">
                    {selectedComp.potPercent ?? 25}% ({getEffectiveResistanceOhms(selectedComp)} Ω)
                  </span>
                </label>
                <input
                  type="range"
                  aria-label="Potentiometer wiper percent"
                  min={1}
                  max={100}
                  value={selectedComp.potPercent ?? 25}
                  onChange={(e) =>
                    void runAction('update-component', {
                      id: selectedComp.id,
                      potPercent: Number(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>
            )}

            {selectedComp.type === 'logic-gate' && (
              <div className="space-y-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">Gate Truth Function</span>
                <div className="grid grid-cols-4 gap-1">
                  {(['AND', 'OR', 'NAND', 'XOR'] as LogicGateKind[]).map((gk) => (
                    <Button
                      key={gk}
                      type="button"
                      size="sm"
                      variant={selectedComp.gateKind === gk ? 'default' : 'outline'}
                      onClick={() =>
                        void runAction('update-component', { id: selectedComp.id, gateKind: gk })
                      }
                    >
                      {gk}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {selectedComp.type === 'digital-ic' && (
              <div className="space-y-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">IC Function</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['INVERTER', 'BUFFER'] as DigitalIcKind[]).map((ik) => (
                    <Button
                      key={ik}
                      type="button"
                      size="sm"
                      variant={selectedComp.icKind === ik ? 'default' : 'outline'}
                      onClick={() =>
                        void runAction('update-component', { id: selectedComp.id, icKind: ik })
                      }
                    >
                      {ik}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {selectedComp.type === 'power-source' && (
              <div className="space-y-2 border-t border-border pt-2">
                <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-400">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>VirtualGPIO Bridge / Voltage</span>
                </div>
                {deviceId === 'flipper-zero' && gpioPins.PA7 && (
                  <div className="rounded border border-border bg-background/60 p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span>Pin PA7: {gpioPins.PA7.mode.toUpperCase()}</span>
                      <span className="font-mono text-emerald-400">{gpioPins.PA7.level}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={selectedComp.gpioPinId === 'PA7' ? 'secondary' : 'outline'}
                        onClick={() =>
                          void runAction('update-component', {
                            id: selectedComp.id,
                            gpioPinId: selectedComp.gpioPinId === 'PA7' ? null : 'PA7',
                          })
                        }
                      >
                        {selectedComp.gpioPinId === 'PA7' ? 'Unlink PA7' : 'Link PA7'}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          void runAction(
                            'set-gpio-pin',
                            { pinId: 'PA7', mode: 'output', level: 'HIGH' },
                            'Set VirtualGPIO PA7 OUTPUT HIGH',
                          )
                        }
                      >
                        Drive PA7 HIGH
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void runAction(
                            'set-gpio-pin',
                            { pinId: 'PA7', mode: 'output', level: 'LOW' },
                            'Set VirtualGPIO PA7 OUTPUT LOW',
                          )
                        }
                      >
                        Drive PA7 LOW
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Connected Wires List */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-2 text-xs">
        <div className="font-medium text-foreground">Active Wires ({wires.length})</div>
        {wires.length === 0 ? (
          <div className="text-muted-foreground">No wires connected.</div>
        ) : (
          <div className="divide-y divide-border max-h-40 overflow-y-auto">
            {wires.map((w) => (
              <div key={w.id} className="py-1.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="truncate text-muted-foreground">
                  {w.fromComponentId}:{w.fromPinId} → {w.toComponentId}:{w.toPinId}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void runAction('disconnect-wire', { id: w.id }, `Disconnected ${w.id}`)
                  }
                  className="text-red-400 hover:text-red-300 cursor-pointer shrink-0"
                  title="Disconnect wire"
                >
                  <Unplug className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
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
      primaryActionLabel="Evaluate Circuit"
      onPrimaryAction={() =>
        void runAction('evaluate', {}, 'Evaluated Workbench circuit')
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
      sidebarExtra={sidebarExtra}
      mainWorkspace={mainWorkspace}
      inspectorPanel={inspectorPanel}
      warningsBanner={warningsBanner}
    />
  );
}
