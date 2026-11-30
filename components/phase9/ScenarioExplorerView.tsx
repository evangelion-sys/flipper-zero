'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  Cpu,
  Layers,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { MULTI_SYSTEM_SCENARIOS } from '@/core/scenarios/MultiSystemScenarios';
import type { AdvancedScenarioDefinition } from '@/core/scenarios/ScenarioTypes';
import { sharedScenarioManager } from '@/core/scenarios/ScenarioOrchestrator';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const EMPTY_SCENARIO_MAP: Record<string, ReturnType<typeof sharedScenarioManager.listStatuses>[string]> = {};

function useScenarioManagerSnapshot() {
  const [tick, setTick] = useState(0);
  useSyncExternalStore(
    (cb) =>
      sharedScenarioManager.subscribe(() => {
        setTick((t) => t + 1);
        cb();
      }),
    () => tick,
    () => 0,
  );
  return sharedScenarioManager.listStatuses();
}

export function ScenarioExplorerView({
  onOpenScenario,
}: {
  onOpenScenario: (scenarioId: string) => void;
}) {
  const runStates = useScenarioManagerSnapshot() ?? EMPTY_SCENARIO_MAP;
  const [selectedId, setSelectedId] = useState<string>(MULTI_SYSTEM_SCENARIOS[0].id);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (difficultyFilter === 'all') return MULTI_SYSTEM_SCENARIOS;
    return MULTI_SYSTEM_SCENARIOS.filter((s) => s.difficulty === difficultyFilter);
  }, [difficultyFilter]);

  const briefedScenario: AdvancedScenarioDefinition =
    MULTI_SYSTEM_SCENARIOS.find((s) => s.id === selectedId) ?? MULTI_SYSTEM_SCENARIOS[0];
  const briefState = runStates[briefedScenario.id];

  const handleLaunchOrResume = async (scenarioId: string) => {
    setLaunchingId(scenarioId);
    setLaunchError(null);
    try {
      const orch = sharedScenarioManager.getOrCreate(scenarioId);
      const st = orch.getStatus();
      if (st === 'not-started') {
        await orch.initializeAndStart();
      } else if (st === 'paused') {
        await orch.resume();
      }
      onOpenScenario(scenarioId);
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : 'Failed to initialize scenario.');
    } finally {
      setLaunchingId(null);
    }
  };

  const handleReset = async (scenarioId: string) => {
    setLaunchingId(scenarioId);
    setLaunchError(null);
    try {
      const orch = sharedScenarioManager.getOrCreate(scenarioId);
      await orch.resetScenario();
      onOpenScenario(scenarioId);
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : 'Failed to reset scenario.');
    } finally {
      setLaunchingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="font-mono text-xs text-emerald-400">
            PHASE 9 · ADVANCED SCENARIO ENGINE
          </div>
          <h2 className="font-display text-xl font-semibold text-foreground mt-0.5">
            Multi-System Investigation Scenarios (A–F)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Coordinated cross-domain investigations spanning hardware buses, RF protocols, Flipper One Virtual OS, networking, and fault recovery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {['all', 'Foundation', 'Intermediate', 'Advanced', 'Capstone'].map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setDifficultyFilter(diff)}
              className={cn(
                'rounded border px-2.5 py-1 font-mono cursor-pointer transition-colors',
                difficultyFilter === diff
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {diff === 'all' ? 'All Levels' : diff}
            </button>
          ))}
        </div>
      </div>

      {launchError && (
        <div
          role="alert"
          className="rounded border border-red-500/40 bg-red-950/20 px-3 py-2 text-xs font-mono text-red-300"
        >
          {launchError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Scenario Directory Cards */}
        <div className="lg:col-span-7 grid gap-3">
          {filtered.map((sc) => {
            const rt = runStates[sc.id];
            const status = rt?.status ?? 'not-started';
            const completedCount = rt
              ? Object.values(rt.taskStates).filter((t) => t.status === 'completed').length
              : 0;
            const selected = sc.id === briefedScenario.id;

            return (
              <div
                key={sc.id}
                onClick={() => setSelectedId(sc.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(sc.id);
                  }
                }}
                className={cn(
                  'rounded-lg border p-4 text-left space-y-2.5 transition-colors cursor-pointer',
                  selected
                    ? 'border-emerald-500/60 bg-card'
                    : 'border-border bg-card/60 hover:border-slate-700',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-mono text-emerald-400">
                    <span>SCENARIO {sc.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sc.difficulty.toUpperCase()}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-muted-foreground tabular-nums">
                      ~{sc.estimatedMinutes} min
                    </span>
                  </div>
                  <span
                    className={cn(
                      'font-mono text-[11px] uppercase',
                      status === 'completed'
                        ? 'text-emerald-400'
                        : status === 'running' || status === 'paused'
                          ? 'text-sky-300'
                          : status === 'failed'
                            ? 'text-amber-400'
                            : 'text-muted-foreground',
                    )}
                  >
                    {status}
                  </span>
                </div>

                <h3 className="font-display text-base font-semibold text-foreground">{sc.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{sc.summary}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px] font-mono text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <Cpu className="h-3 w-3 text-emerald-400" />
                      {sc.primaryDeviceId}
                    </span>
                    <span>· {sc.tasks.length} tasks ({completedCount} done)</span>
                    {sc.usesVirtualOS && (
                      <span className="inline-flex items-center gap-1 text-sky-300">
                        <Terminal className="h-3 w-3" />
                        Virtual OS
                      </span>
                    )}
                  </div>
                  <span className="text-emerald-400 inline-flex items-center gap-1">
                    Briefing <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Scenario Briefing Panel (Interface 2) */}
        <aside
          aria-label="Scenario briefing"
          className="lg:col-span-5 rounded-lg border border-border bg-card p-5 space-y-4 sticky top-4"
        >
          <div className="space-y-1 border-b border-border pb-3">
            <div className="font-mono text-xs text-emerald-400">
              SCENARIO BRIEFING · {briefedScenario.code}
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground">
              {briefedScenario.title}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {briefedScenario.summary}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-medium text-foreground">Investigation Objectives</div>
            <ul className="space-y-1 text-slate-300">
              {briefedScenario.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2">
                  <span className="font-mono text-emerald-400">·</span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-2 border-t border-border pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Required Modules</span>
              <span className="font-mono text-foreground text-right">
                {briefedScenario.requiredModules.map((m) => m.moduleId).join(', ') ||
                  'VirtualOSKernel'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Capabilities</span>
              <span className="font-mono text-foreground">
                {briefedScenario.requiredCapabilities.join(', ')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Initial Faults</span>
              <span className="font-mono text-amber-300 tabular-nums">
                {briefedScenario.initialFaultIds.length} pre-injected
              </span>
            </div>
          </div>

          <div className="rounded border border-border bg-background/60 p-3 space-y-1 text-xs">
            <div className="flex items-center gap-1.5 font-mono text-emerald-400">
              <Layers className="h-3.5 w-3.5" />
              <span>Recovery Strategy</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {briefedScenario.recoveryStrategy}
            </p>
          </div>

          <div className="rounded border border-border bg-background/60 p-3 space-y-1 text-xs">
            <div className="flex items-center gap-1.5 font-mono text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Safety Boundary</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {briefedScenario.safetyBoundary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button
              size="sm"
              className="flex-1"
              disabled={launchingId === briefedScenario.id}
              onClick={() => handleLaunchOrResume(briefedScenario.id)}
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {briefState && briefState.status !== 'not-started'
                  ? 'Open Active Workspace'
                  : 'Launch Scenario'}
              </span>
            </Button>

            {briefState && briefState.status !== 'not-started' && (
              <Button
                size="sm"
                variant="outline"
                disabled={launchingId === briefedScenario.id}
                onClick={() => handleReset(briefedScenario.id)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </Button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
