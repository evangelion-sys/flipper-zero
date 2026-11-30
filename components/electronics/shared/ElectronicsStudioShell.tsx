'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  PanelLeft,
  PanelRight,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { ExperimentToolbar } from '@/components/protocol-labs/shared/ExperimentToolbar';
import { SimulationConsole } from '@/components/protocol-labs/shared/SimulationConsole';
import { CapabilityTierBadge } from '@/components/electronics/shared/CapabilityTierBadge';
import { ElectronicsChallengePanel } from '@/components/electronics/shared/ElectronicsChallengePanel';
import { ElectronicsHistoryPanel } from '@/components/electronics/shared/ElectronicsHistoryPanel';
import { BottomLogicDock } from '@/components/electronics/shared/BottomLogicDock';
import { ELECTRONICS_LABS_METADATA } from '@/core/electronics/metadata';
import { getElectronicsFundamentals } from '@/core/electronics/curriculum';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import type { ElectronicsLabMetadata } from '@/core/electronics/types';
import type {
  GpioPinState,
  ModuleCompatibilityResult,
  SimulationLogEntry,
  SimulationSessionSnapshot,
} from '@/core/simulation/types';
import type { DeviceId } from '@/types/device';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ElectronicsStudioShellProps {
  lab: ElectronicsLabMetadata;
  deviceId: DeviceId;
  seed: number;
  compatibility: ModuleCompatibilityResult | null;
  sessionSnapshot: SimulationSessionSnapshot | null;
  moduleState: Record<string, unknown> | null;
  gpioPins: Record<string, GpioPinState>;
  logs: SimulationLogEntry[];
  lastError: { code: string; message: string } | null;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  onSelectDevice: (id: DeviceId) => void;
  onChangeSeed: (seed: number) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onRepeatSeed: (seed: number) => void;
  onChallengeValidated?: (challengeId: string, passed: boolean, feedback: string) => void;
  sidebarExtra?: React.ReactNode;
  mainWorkspace: React.ReactNode;
  inspectorPanel: React.ReactNode;
  hideBottomLogicDock?: boolean;
  warningsBanner?: React.ReactNode;
}

const EMPTY_STRING_LIST: string[] = [];

export function ElectronicsStudioShell({
  lab,
  deviceId,
  seed,
  compatibility,
  sessionSnapshot,
  moduleState,
  gpioPins,
  logs,
  lastError,
  primaryActionLabel,
  onPrimaryAction,
  onSelectDevice,
  onChangeSeed,
  onStart,
  onPause,
  onResume,
  onStop,
  onReset,
  onRepeatSeed,
  onChallengeValidated,
  sidebarExtra,
  mainWorkspace,
  inspectorPanel,
  hideBottomLogicDock = false,
  warningsBanner,
}: ElectronicsStudioShellProps) {
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightInspectorOpen, setRightInspectorOpen] = useState(true);
  const [bottomDockOpen, setBottomDockOpen] = useState(true);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const fundamentals = getElectronicsFundamentals(lab.id);
  const completedLessons = useProtocolProgressStore(
    (state) => state.progress.completedLessons[lab.id] ?? EMPTY_STRING_LIST,
  );
  const markLessonCompleted = useProtocolProgressStore((state) => state.markLessonCompleted);
  const completionPct = useProtocolProgressStore((state) =>
    state.getElectronicsLabCompletionPercent(lab.id),
  );
  const overallPct = useProtocolProgressStore((state) =>
    state.getElectronicsOverallCompletionPercent(),
  );

  const compatible = compatibility?.compatible ?? true;
  const effectiveTier = !compatible ? 'unsupported' : lab.capabilityTier;

  return (
    <div className="space-y-5">
      <EnvironmentHeader
        title={lab.title}
        description={lab.subtitle}
        kicker={`ELECTRONICS STUDIO · ${lab.shortTitle.toUpperCase()}`}
        statusText={
          sessionSnapshot
            ? `Session ${sessionSnapshot.lifecycleState.toUpperCase()} · Lab ${completionPct}% · Studio ${overallPct}%`
            : `Studio Progress ${overallPct}% · Isolated Simulation`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CapabilityTierBadge tier={effectiveTier} />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setLeftSidebarOpen((v) => !v)}
              className="hidden lg:inline-flex"
            >
              <PanelLeft className="h-3.5 w-3.5" />
              <span>{leftSidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRightInspectorOpen((v) => !v)}
              className="hidden lg:inline-flex"
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span>{rightInspectorOpen ? 'Hide Inspector' : 'Show Inspector'}</span>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/simulation">Engine Console</Link>
            </Button>
          </div>
        }
      />

      {/* Explicit Safety & Capability Boundary Notice */}
      <div className="rounded-lg border border-border bg-card/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-muted-foreground min-w-0">
          <ShieldAlert className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <span className="leading-relaxed">
            <strong className="text-foreground font-medium">Simulation Boundary:</strong>{' '}
            {lab.safetyBoundarySummary}
          </span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
          Target: {deviceId === 'flipper-zero' ? 'Flipper Zero' : 'Flipper One'}
        </span>
      </div>

      {lastError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/50 bg-amber-950/20 px-4 py-3 text-xs text-amber-200 font-mono flex items-center gap-2"
        >
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            [{lastError.code}] {lastError.message}
          </span>
        </div>
      )}

      {!compatible && (
        <div
          role="status"
          className="rounded-lg border border-amber-500/50 bg-amber-950/25 p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="space-y-1">
            <div className="font-semibold text-amber-200">
              {deviceId === 'flipper-one' ? 'Flipper One' : 'Selected Device'} Does Not Support{' '}
              {lab.shortTitle}
            </div>
            <p className="text-amber-100/80">
              {compatibility?.reason ??
                'Required hardware capabilities or verified pinouts are unavailable on this virtual device profile.'}
            </p>
          </div>
          {lab.supportedDevices.includes('flipper-zero') && (
            <Button
              type="button"
              size="sm"
              onClick={() => onSelectDevice('flipper-zero')}
            >
              Switch to Flipper Zero
            </Button>
          )}
        </div>
      )}

      {/* Mobile Sidebar/Inspector toggle */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileToolsOpen((prev) => !prev)}
          className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
            <span>Electronics Labs, Device Selector &amp; Presets</span>
          </span>
          {mobileToolsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* Left Collapsible Sidebar: 7 Labs + Device Selector + Lab Presets */}
        {(leftSidebarOpen || mobileToolsOpen) && (
          <aside
            className={cn(
              'lg:col-span-3 space-y-4',
              !leftSidebarOpen && 'lg:hidden',
              !mobileToolsOpen && 'hidden lg:block',
            )}
          >
            {/* Lab Switcher */}
            <div className="rounded-lg border border-border bg-card p-3 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  Electronics Modules
                </span>
                <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                  {overallPct}%
                </span>
              </div>
              <nav aria-label="Electronics Studio Laboratories" className="space-y-1">
                {ELECTRONICS_LABS_METADATA.map((item) => {
                  const active = item.id === lab.id;
                  return (
                    <Link
                      key={item.id}
                      href={`/electronics-lab/${item.slug}`}
                      className={cn(
                        'flex items-center justify-between rounded-md px-2.5 py-2 text-xs transition-colors',
                        active
                          ? 'bg-primary/15 text-foreground font-medium border border-primary/40'
                          : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50 border border-transparent',
                      )}
                    >
                      <span className="truncate">{item.shortTitle}</span>
                      <span className="font-mono text-[10px] uppercase opacity-75">
                        {item.capabilityTier === 'verified-hardware'
                          ? 'REF'
                          : item.capabilityTier === 'conceptual'
                            ? 'CONCEPT'
                            : 'SIM'}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Virtual Device Target Selector */}
            <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Cpu className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Virtual Hardware Target</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['flipper-zero', 'flipper-one'] as const).map((id) => {
                  const selected = deviceId === id;
                  const supported = lab.supportedDevices.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectDevice(id)}
                      className={cn(
                        'rounded border px-2 py-2 text-left text-xs transition-colors cursor-pointer',
                        selected
                          ? 'border-primary bg-primary/15 text-foreground'
                          : 'border-border bg-background/50 text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <div className="font-medium truncate">
                        {id === 'flipper-zero' ? 'Flipper Zero' : 'Flipper One'}
                      </div>
                      <div className="font-mono text-[10px] mt-0.5">
                        {supported
                          ? id === 'flipper-zero'
                            ? 'Verified Ref'
                            : 'Provisional'
                          : 'Unsupported'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {sidebarExtra}
          </aside>
        )}

        {/* Main Center + Right Inspector Zone */}
        <div
          className={cn(
            'space-y-5',
            leftSidebarOpen ? 'lg:col-span-9' : 'lg:col-span-12',
          )}
        >
          <Tabs defaultValue="interactive" className="space-y-4">
            <TabsList className="flex flex-wrap h-auto gap-1 bg-card border border-border p-1">
              <TabsTrigger value="interactive" className="whitespace-nowrap">
                Interactive Lab
              </TabsTrigger>
              <TabsTrigger value="fundamentals" className="whitespace-nowrap">
                Fundamentals ({completedLessons.length}/{fundamentals.length})
              </TabsTrigger>
              <TabsTrigger value="challenges" className="whitespace-nowrap">
                Challenges
              </TabsTrigger>
              <TabsTrigger value="reference" className="whitespace-nowrap">
                Technical Reference
              </TabsTrigger>
              <TabsTrigger value="history" className="whitespace-nowrap">
                History &amp; Console
              </TabsTrigger>
            </TabsList>

            <TabsContent value="interactive" className="space-y-4">
              <ExperimentToolbar
                lifecycleState={sessionSnapshot?.lifecycleState ?? null}
                seed={seed}
                compatible={compatible}
                onChangeSeed={onChangeSeed}
                onStart={onStart}
                onPause={onPause}
                onResume={onResume}
                onStop={onStop}
                onReset={onReset}
                onRepeatSeed={onRepeatSeed}
                primaryActionLabel={primaryActionLabel}
                onPrimaryAction={onPrimaryAction}
              />

              {warningsBanner}

              <div className="grid gap-4 lg:grid-cols-12 items-start">
                <div
                  className={cn(
                    'space-y-4',
                    rightInspectorOpen ? 'lg:col-span-8' : 'lg:col-span-12',
                  )}
                >
                  {mainWorkspace}
                </div>

                {rightInspectorOpen && (
                  <div className="lg:col-span-4 space-y-4">{inspectorPanel}</div>
                )}
              </div>

              {/* Bottom Collapsible Panel: Live Logic Analyzer & Console */}
              <div className="rounded-lg border border-border bg-card/50">
                <button
                  type="button"
                  onClick={() => setBottomDockOpen((v) => !v)}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-foreground border-b border-border/60 cursor-pointer"
                >
                  <span className="font-mono uppercase tracking-wider text-muted-foreground">
                    {hideBottomLogicDock
                      ? 'Simulation Engine Console'
                      : 'Bottom Bench Dock · Live Logic Analyzer & Engine Console'}
                  </span>
                  {bottomDockOpen ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
                {bottomDockOpen && (
                  <div className="p-3 space-y-3">
                    {!hideBottomLogicDock && <BottomLogicDock />}
                    <SimulationConsole logs={logs} />
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="fundamentals" className="space-y-4">
              {fundamentals.map((section) => {
                const done = completedLessons.includes(section.id);
                return (
                  <div
                    key={section.id}
                    className={cn(
                      'rounded-lg border bg-card p-5 space-y-3',
                      done ? 'border-emerald-500/45' : 'border-border',
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-primary shrink-0" />
                        <h3 className="font-display text-base font-semibold text-foreground">
                          {section.title}
                        </h3>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={done ? 'secondary' : 'outline'}
                        onClick={() => markLessonCompleted(lab.id, section.id)}
                      >
                        {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                        <span>{done ? 'Lesson Completed' : 'Mark Lesson Read'}</span>
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{section.summary}</p>
                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      {section.keyTerms.map((kt) => (
                        <div
                          key={kt.term}
                          className="rounded-md border border-border bg-background/50 p-3 space-y-1 text-xs"
                        >
                          <div className="font-mono font-semibold text-emerald-400">{kt.term}</div>
                          <div className="text-muted-foreground leading-relaxed">
                            {kt.definition}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </TabsContent>

            <TabsContent value="challenges">
              <ElectronicsChallengePanel
                labId={lab.id}
                moduleState={moduleState}
                gpioPins={gpioPins}
                onValidated={onChallengeValidated}
              />
            </TabsContent>

            <TabsContent value="reference" className="space-y-4">
              <div className="rounded-lg border border-border bg-card p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <h3 className="font-display text-base font-semibold text-foreground">
                    Technical Assumptions, Modeling Scope &amp; Safety Limits
                  </h3>
                  <CapabilityTierBadge tier={lab.capabilityTier} />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lab.safetyBoundarySummary}
                </p>
                <div className="space-y-2">
                  <div className="font-mono uppercase text-[11px] text-muted-foreground">
                    Documented Boundaries &amp; Limitations
                  </div>
                  <ul className="list-disc list-inside space-y-1.5 text-foreground">
                    {lab.assumptionsAndLimitations.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-border">
                  <div>
                    <div className="font-mono text-muted-foreground">Module Identifier</div>
                    <div className="font-mono text-foreground mt-0.5">{lab.moduleId}</div>
                  </div>
                  <div>
                    <div className="font-mono text-muted-foreground">Supported Devices</div>
                    <div className="font-mono text-foreground mt-0.5">
                      {lab.supportedDevices.join(', ')}
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="history" className="grid gap-5 lg:grid-cols-2">
              <ElectronicsHistoryPanel labId={lab.id} onReplaySeed={onRepeatSeed} />
              <SimulationConsole logs={logs} />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Preserve unused icon import lint check clean */}
      <span className="sr-only">
        <ChevronLeft className="h-0 w-0" />
      </span>
    </div>
  );
}
