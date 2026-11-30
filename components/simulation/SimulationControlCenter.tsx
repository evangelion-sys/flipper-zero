'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Battery,
  BatteryCharging,
  Box,
  Cpu,
  HardDrive,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Square,
  StepForward,
  Terminal,
  Trash2,
} from 'lucide-react';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { Button } from '@/components/ui/button';
import { formatBytes } from '@/components/devices/shared/formatters';
import { useSimulationEngine } from '@/hooks/useSimulationEngine';
import { useDeviceStore } from '@/stores/useDeviceStore';
import type { DeviceId } from '@/types/device';
import type {
  SimulationLogLevel,
  SimulationSpeed,
  VirtualButtonId,
} from '@/core/simulation/types';
import { cn } from '@/lib/utils';

const SPEED_OPTIONS: SimulationSpeed[] = [0.25, 0.5, 1, 2, 4];

export function SimulationControlCenter() {
  const globalDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setGlobalDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);

  const {
    snapshot,
    activeSession,
    lastError,
    subscriberCount,
    setActiveSessionId,
    clearError,
    clearLogs,
    checkCompatibility,
    createSession,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resetSession,
    stepSession,
    setSessionSpeed,
    triggerAction,
    disposeSession,
  } = useSimulationEngine();

  const [targetDeviceId, setTargetDeviceId] = useState<DeviceId>(globalDeviceId);
  const [selectedModuleId, setSelectedModuleId] = useState<string>('button-interaction');
  const [seedInput, setSeedInput] = useState<string>('1337');
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | SimulationLogLevel>('all');
  const [logSearch, setLogSearch] = useState<string>('');

  const devices = snapshot?.devices ?? [];
  const modules = useMemo(() => snapshot?.modules ?? [], [snapshot?.modules]);
  const sessions = snapshot?.sessions ?? [];
  const metrics = snapshot?.metrics;
  const recentLogs = useMemo(() => snapshot?.recentLogs ?? [], [snapshot?.recentLogs]);

  const compatibility = useMemo(() => {
    if (!snapshot || modules.length === 0) return null;
    const exists = modules.some((m) => m.id === selectedModuleId);
    if (!exists) return null;
    return checkCompatibility(targetDeviceId, selectedModuleId);
  }, [checkCompatibility, modules, selectedModuleId, snapshot, targetDeviceId]);

  const filteredLogs = useMemo(() => {
    const query = logSearch.trim().toLowerCase();
    return [...recentLogs]
      .reverse()
      .filter((entry) => {
        if (logLevelFilter !== 'all' && entry.level !== logLevelFilter) return false;
        if (!query) return true;
        return [entry.message, entry.eventType ?? '', entry.moduleId ?? '', entry.sessionId ?? '']
          .join(' ')
          .toLowerCase()
          .includes(query);
      })
      .slice(0, 80);
  }, [logLevelFilter, logSearch, recentLogs]);

  const handleSelectTargetDevice = (id: DeviceId) => {
    setTargetDeviceId(id);
    setGlobalDeviceId(id);
  };

  const handleCreateSession = async () => {
    const parsedSeed = Number.parseInt(seedInput, 10);
    const seed = Number.isFinite(parsedSeed) ? parsedSeed : 1337;
    await createSession({
      deviceId: targetDeviceId,
      moduleId: selectedModuleId,
      seed,
      syncWithVfs: true,
    });
  };

  const isRunning = activeSession?.lifecycleState === 'running';
  const isPaused = activeSession?.lifecycleState === 'paused';
  const isStoppedOrInit =
    activeSession?.lifecycleState === 'initialized' ||
    activeSession?.lifecycleState === 'stopped';

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Simulation Control Center & Diagnostics"
        description="Central React-independent simulation engine orchestrating virtual devices, hardware peripherals, deterministic seeded runs, capability enforcement, and live diagnostics."
        kicker="Phase 4 · Core Simulation Architecture"
        statusText={
          snapshot?.initialized
            ? `Engine Ready · ${sessions.length} Active Session${sessions.length === 1 ? '' : 's'} · Synthetic Only`
            : 'Initializing Engine...'
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/devices/zero">
                <Cpu className="h-3.5 w-3.5" />
                <span>Flipper Zero</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/devices/one">
                <Terminal className="h-3.5 w-3.5" />
                <span>Flipper One</span>
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/diagnostics">
                <Activity className="h-3.5 w-3.5" />
                <span>Diagnostics Center</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/sandbox">
                <Box className="h-3.5 w-3.5" />
                <span>Sandbox</span>
              </Link>
            </Button>
          </>
        }
      />

      {/* Engine Metrics Summary Strip (Zero-pill, single-elevation) */}
      <section
        aria-label="Simulation engine metrics"
        className="rounded-lg border border-border bg-card grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-border"
      >
        <div className="p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Engine State</div>
          <div className="font-mono text-sm font-semibold text-emerald-400">
            {snapshot?.initialized ? 'INITIALIZED' : 'BOOTING'}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {devices.length} devices · {modules.length} modules
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Active Sessions</div>
          <div className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {sessions.length}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Created {metrics?.sessionsCreated ?? 0} · Disposed {metrics?.sessionsDisposed ?? 0}
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Events Published</div>
          <div className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {metrics?.eventsPublished ?? 0}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Delivered {metrics?.eventsDelivered ?? 0}
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Scheduled Ticks</div>
          <div className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {metrics?.scheduledTicksExecuted ?? 0}
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Avg {metrics?.averageTaskDurationMs ?? 0} ms
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Diagnostics</div>
          <div
            className={cn(
              'font-mono text-sm font-semibold tabular-nums',
              (metrics?.errorsRecorded ?? 0) > 0 ? 'text-amber-400' : 'text-foreground',
            )}
          >
            {metrics?.errorsRecorded ?? 0} Errors · {metrics?.warningsRecorded ?? 0} Warn
          </div>
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Bus listeners: {metrics?.activeListeners ?? 0} · UI retainers: {subscriberCount}
          </div>
        </div>
      </section>

      {/* Surface typed engine / capability errors clearly */}
      {lastError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/50 bg-amber-950/20 px-4 py-3 flex items-start justify-between gap-4 text-xs"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-mono font-semibold text-amber-300">{lastError.code}</div>
              <p className="text-amber-100/90 leading-relaxed">{lastError.message}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={clearError}>
            Dismiss
          </Button>
        </div>
      )}

      {/* Session Launcher + Active Sessions Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Create Session & Capability Matrix */}
        <section
          aria-label="Create simulation session"
          className="lg:col-span-5 rounded-lg border border-border bg-card p-5 space-y-5"
        >
          <div className="border-b border-border pb-3">
            <h2 className="font-display text-base font-semibold text-foreground">
              Launch Simulation Session
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select a virtual device profile, simulation module, and deterministic PRNG seed.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-foreground">Target Virtual Device</div>
            <div className="grid grid-cols-2 gap-2">
              {devices.map((device) => {
                const selected = device.id === targetDeviceId;
                return (
                  <button
                    key={device.id}
                    type="button"
                    onClick={() => handleSelectTargetDevice(device.id)}
                    aria-pressed={selected}
                    className={cn(
                      'rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer',
                      selected
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <div className="text-xs font-semibold text-foreground">{device.profile.name}</div>
                    <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                      {device.profile.codeName} · {device.hardwareCertainty}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="sim-module-select" className="text-xs font-medium text-foreground block">
              Simulation Module
            </label>
            <select
              id="sim-module-select"
              value={selectedModuleId}
              onChange={(event) => setSelectedModuleId(event.target.value)}
              className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {modules.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.name} ({mod.id})
                </option>
              ))}
            </select>
            {modules
              .filter((m) => m.id === selectedModuleId)
              .map((mod) => (
                <p key={mod.id} className="text-xs text-muted-foreground leading-relaxed">
                  {mod.description}
                </p>
              ))}
          </div>

          {/* Compatibility status */}
          {compatibility && (
            <div
              className={cn(
                'rounded-md border px-3 py-2.5 text-xs space-y-1',
                compatibility.compatible
                  ? 'border-emerald-500/40 bg-emerald-950/15 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-950/15 text-amber-300',
              )}
            >
              <div className="font-mono font-semibold flex items-center gap-1.5">
                {!compatibility.compatible && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                <span>
                  {compatibility.compatible
                    ? `Compatible with ${targetDeviceId}`
                    : `Incompatible with ${targetDeviceId}`}
                </span>
              </div>
              {compatibility.reason && (
                <p className="text-[11px] leading-relaxed text-amber-200/90">
                  {compatibility.reason}
                </p>
              )}
            </div>
          )}

          <div className="flex items-end gap-3">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="sim-seed-input" className="text-xs font-medium text-foreground block">
                Deterministic Seed
              </label>
              <input
                id="sim-seed-input"
                type="number"
                value={seedInput}
                onChange={(event) => setSeedInput(event.target.value)}
                className="w-full h-9 rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button type="button" onClick={handleCreateSession}>
              <Play className="h-3.5 w-3.5" />
              <span>
                {compatibility && !compatibility.compatible
                  ? 'Attempt Create (Test Guard)'
                  : 'Create Session'}
              </span>
            </Button>
          </div>
        </section>

        {/* Right: Active Sessions & Lifecycle Controls */}
        <section
          aria-label="Active simulation sessions"
          className="lg:col-span-7 rounded-lg border border-border bg-card p-5 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Active Sessions &amp; Lifecycle Controls
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage isolated simulation instances, speed scaling, step execution, and triggers.
              </p>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {sessions.length} running/ready
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-border rounded-md px-4">
              <Activity className="h-5 w-5 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium text-foreground">No Simulation Sessions Created</div>
              <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                Select a virtual device and module on the left and click Create Session to inspect
                live lifecycle transitions, peripherals, and deterministic logs.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Session Tabs */}
              <div className="flex flex-wrap gap-2">
                {sessions.map((session) => {
                  const selected = session.sessionId === activeSession?.sessionId;
                  return (
                    <button
                      key={session.sessionId}
                      type="button"
                      onClick={() => setActiveSessionId(session.sessionId)}
                      className={cn(
                        'rounded-md border px-3 py-1.5 text-left text-xs transition-colors cursor-pointer',
                        selected
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <div className="font-mono font-semibold text-foreground">
                        {session.moduleId} · {session.deviceId === 'flipper-zero' ? 'Zero' : 'One'}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {session.lifecycleState} · {session.virtualTimeMs}ms
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeSession && (
                <div className="space-y-4 border-t border-border pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="font-mono text-foreground">
                      <span className="text-muted-foreground">Session: </span>
                      <span>{activeSession.sessionId}</span>
                      <span aria-hidden="true"> · </span>
                      <span
                        data-testid="session-lifecycle-state"
                        className="text-emerald-400 uppercase"
                      >
                        {activeSession.lifecycleState}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-muted-foreground">
                      Seed {activeSession.seed} · Clock {activeSession.virtualTimeMs}ms · Ticks{' '}
                      {activeSession.tickCount}
                    </div>
                  </div>

                  {/* Lifecycle Action Bar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={!isStoppedOrInit}
                      onClick={() => startSession(activeSession.sessionId)}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Start</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!isRunning}
                      onClick={() => pauseSession(activeSession.sessionId)}
                    >
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!isPaused}
                      onClick={() => resumeSession(activeSession.sessionId)}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Resume</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!isRunning && !isPaused}
                      onClick={() => stopSession(activeSession.sessionId)}
                    >
                      <Square className="h-3.5 w-3.5" />
                      <span>Stop</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => resetSession(activeSession.sessionId)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => stepSession(activeSession.sessionId, 500)}
                    >
                      <StepForward className="h-3.5 w-3.5" />
                      <span>Step +500ms</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => disposeSession(activeSession.sessionId)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Dispose</span>
                    </Button>
                  </div>

                  {/* Speed Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                      <span>Simulation Clock Speed</span>
                    </span>
                    <div className="inline-flex rounded-md border border-border bg-background p-0.5">
                      {SPEED_OPTIONS.map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setSessionSpeed(activeSession.sessionId, spd)}
                          aria-pressed={activeSession.speed === spd}
                          className={cn(
                            'px-2.5 py-1 font-mono text-[11px] rounded-sm cursor-pointer transition-colors',
                            activeSession.speed === spd
                              ? 'bg-secondary text-foreground'
                              : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Module-specific Interactive Triggers */}
                  <div className="border-t border-border pt-3 space-y-2">
                    <div className="text-xs font-medium text-foreground">
                      Module Interactive Triggers ({activeSession.moduleName})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeSession.moduleId === 'button-interaction' && (
                        <>
                          {(['up', 'down', 'ok', 'back'] as VirtualButtonId[]).map((btn) => (
                            <Button
                              key={btn}
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                triggerAction(activeSession.sessionId, 'tap-button', { button: btn })
                              }
                            >
                              Tap {btn.toUpperCase()}
                            </Button>
                          ))}
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              triggerAction(activeSession.sessionId, 'cycle-seed-input')
                            }
                          >
                            PRNG Input
                          </Button>
                        </>
                      )}

                      {activeSession.moduleId === 'battery-simulation' && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              triggerAction(activeSession.sessionId, 'toggle-charging')
                            }
                          >
                            Toggle Charging
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => triggerAction(activeSession.sessionId, 'step-tick')}
                          >
                            Apply Battery Tick
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              triggerAction(activeSession.sessionId, 'set-profile', {
                                profileId: 'accelerated-drain-demo',
                              })
                            }
                          >
                            Low-Battery Threshold Demo
                          </Button>
                        </>
                      )}

                      {activeSession.moduleId === 'gpio-logic' && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              triggerAction(activeSession.sessionId, 'toggle-pin', { pinId: 'PA7' })
                            }
                          >
                            Toggle PA7
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              triggerAction(activeSession.sessionId, 'toggle-pin', { pinId: 'PA6' })
                            }
                          >
                            Toggle PA6
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => triggerAction(activeSession.sessionId, 'step-wave')}
                          >
                            Step Wave Pattern
                          </Button>
                        </>
                      )}

                      {activeSession.moduleId === 'storage-operations' && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              triggerAction(activeSession.sessionId, 'write-sample')
                            }
                          >
                            Write Synthetic Trace
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => triggerAction(activeSession.sessionId, 'delete-last')}
                          >
                            Delete Last Trace
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Live Peripheral State Telemetry */}
      {activeSession && (
        <section aria-label="Virtual peripheral telemetry" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* VirtualDisplay */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">VirtualDisplay</span>
              <span className="font-mono text-muted-foreground">
                {activeSession.peripherals.display.width}×{activeSession.peripherals.display.height}
              </span>
            </div>
            <div className="rounded border border-border bg-[#0A0F14] p-3 font-mono text-[11px] space-y-1 text-emerald-300">
              <div className="font-semibold border-b border-emerald-950/60 pb-1">
                {activeSession.peripherals.display.screenTitle}
              </div>
              {activeSession.peripherals.display.lines.map((line, idx) => (
                <div key={idx} className="truncate text-emerald-200/90">
                  {line}
                </div>
              ))}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground tabular-nums">
              Brightness {activeSession.peripherals.display.brightness}% · Refreshes{' '}
              {activeSession.peripherals.display.refreshCount}
            </div>
          </div>

          {/* VirtualButtons & VirtualBattery */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Buttons &amp; Battery</span>
              {activeSession.peripherals.battery.isCharging ? (
                <BatteryCharging className="h-4 w-4 text-emerald-400" />
              ) : (
                <Battery className="h-4 w-4 text-primary" />
              )}
            </div>
            <div className="divide-y divide-border text-xs">
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-muted-foreground">Battery Charge</span>
                <span
                  className={cn(
                    'font-mono tabular-nums',
                    activeSession.peripherals.battery.isLowBattery
                      ? 'text-amber-400'
                      : 'text-foreground',
                  )}
                >
                  {activeSession.peripherals.battery.chargePercent}% ·{' '}
                  {activeSession.peripherals.battery.isCharging ? 'Charging' : 'Discharging'}
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-muted-foreground">Total Button Presses</span>
                <span className="font-mono tabular-nums text-foreground">
                  {activeSession.peripherals.buttons.totalPresses}
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-muted-foreground">Last Input</span>
                <span className="font-mono text-emerald-400">
                  {activeSession.peripherals.buttons.lastButton ?? 'None'}
                </span>
              </div>
            </div>
          </div>

          {/* VirtualGPIO */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">VirtualGPIO</span>
              <span className="font-mono text-muted-foreground tabular-nums">
                {activeSession.peripherals.gpio.transitionCount} edges
              </span>
            </div>
            <div className="divide-y divide-border text-[11px] font-mono max-h-36 overflow-y-auto">
              {Object.values(activeSession.peripherals.gpio.pins)
                .slice(0, 6)
                .map((pin) => (
                  <div key={pin.id} className="py-1 flex items-center justify-between gap-2">
                    <span className="text-foreground">{pin.id}</span>
                    <span className="text-muted-foreground">{pin.mode}</span>
                    <span
                      className={
                        pin.level === 'HIGH' ? 'text-emerald-400 font-semibold' : 'text-slate-400'
                      }
                    >
                      {pin.level}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* VirtualStorage */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">VirtualStorage (VFS)</span>
              <HardDrive className="h-4 w-4 text-primary" />
            </div>
            <div className="divide-y divide-border text-xs">
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-muted-foreground">Used / Quota</span>
                <span className="font-mono tabular-nums text-foreground">
                  {formatBytes(activeSession.peripherals.storage.usedBytes)} /{' '}
                  {formatBytes(activeSession.peripherals.storage.capacityBytes)}
                </span>
              </div>
              <div className="py-1.5 flex items-center justify-between">
                <span className="text-muted-foreground">Entries</span>
                <span className="font-mono tabular-nums text-foreground">
                  {activeSession.peripherals.storage.nodeCount}
                </span>
              </div>
              <div className="py-1.5 space-y-0.5">
                <div className="text-muted-foreground">Last VFS Action</div>
                <div className="font-mono text-[11px] text-foreground truncate">
                  {activeSession.peripherals.storage.lastOperation ?? 'Mounted seed snapshot'}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Diagnostics Event Log */}
      <section
        aria-label="Simulation event log and diagnostics"
        className="rounded-lg border border-border bg-card p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-base font-semibold text-foreground">
              Diagnostics &amp; Event Log
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Bounded ring-buffer log of engine events, peripheral updates, warnings, and errors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter log level"
              value={logLevelFilter}
              onChange={(event) =>
                setLogLevelFilter(event.target.value as 'all' | SimulationLogLevel)
              }
              className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
            >
              <option value="all">All Levels</option>
              <option value="info">Info</option>
              <option value="warn">Warnings</option>
              <option value="error">Errors</option>
            </select>
            <input
              type="text"
              aria-label="Search simulation logs"
              placeholder="Filter logs..."
              value={logSearch}
              onChange={(event) => setLogSearch(event.target.value)}
              className="h-8 w-44 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
            />
            <Button type="button" size="sm" variant="outline" onClick={clearLogs}>
              Clear Logs
            </Button>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No diagnostic log entries match the current filter.
          </div>
        ) : (
          <div className="divide-y divide-border max-h-72 overflow-y-auto font-mono text-[11px]">
            {filteredLogs.map((entry) => (
              <div
                key={entry.id}
                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'uppercase shrink-0 w-11',
                      entry.level === 'error'
                        ? 'text-red-400'
                        : entry.level === 'warn'
                          ? 'text-amber-400'
                          : 'text-emerald-400',
                    )}
                  >
                    {entry.level}
                  </span>
                  <span className="text-muted-foreground shrink-0">[{entry.category}]</span>
                  {entry.eventType && (
                    <span className="text-primary shrink-0">{entry.eventType}</span>
                  )}
                  <span className="text-foreground truncate">{entry.message}</span>
                </div>
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  #{entry.sequence} {entry.sessionId ? `· ${entry.sessionId}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
