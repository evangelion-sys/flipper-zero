'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CheckCircle2, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { SafetyNotice } from '@/components/protocol-labs/shared/SafetyNotice';
import { ExperimentToolbar } from '@/components/protocol-labs/shared/ExperimentToolbar';
import { VirtualDevicePanel } from '@/components/protocol-labs/shared/VirtualDevicePanel';
import { SimulationConsole } from '@/components/protocol-labs/shared/SimulationConsole';
import { ChallengePanel } from '@/components/protocol-labs/shared/ChallengePanel';
import { ExperimentHistory } from '@/components/protocol-labs/shared/ExperimentHistory';
import { getFundamentalsForLab } from '@/core/protocol-labs/curriculum';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import type { ProtocolLabMetadata } from '@/core/protocol-labs/types';
import type {
  ModuleCompatibilityResult,
  SimulationLogEntry,
  SimulationSessionSnapshot,
} from '@/core/simulation/types';
import type { DeviceId } from '@/types/device';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LabWorkspaceProps {
  lab: ProtocolLabMetadata;
  deviceId: DeviceId;
  seed: number;
  compatibility: ModuleCompatibilityResult | null;
  sessionSnapshot: SimulationSessionSnapshot | null;
  moduleState: Record<string, unknown> | null;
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
  controlsPanel: React.ReactNode;
  visualizationStage: React.ReactNode;
  inspectorPanel: React.ReactNode;
}

const EMPTY_STRING_LIST: string[] = [];

export function LabWorkspace({
  lab,
  deviceId,
  seed,
  compatibility,
  sessionSnapshot,
  moduleState,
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
  controlsPanel,
  visualizationStage,
  inspectorPanel,
}: LabWorkspaceProps) {
  const [inspectorOpenMobile, setInspectorOpenMobile] = useState(false);
  const fundamentals = getFundamentalsForLab(lab.id);
  const completedLessons = useProtocolProgressStore(
    (state) => state.progress.completedLessons[lab.id] ?? EMPTY_STRING_LIST,
  );
  const markLessonCompleted = useProtocolProgressStore((state) => state.markLessonCompleted);
  const completionPct = useProtocolProgressStore((state) =>
    state.getLabCompletionPercent(lab.id),
  );

  const compatible = compatibility?.compatible ?? true;

  return (
    <div className="space-y-6">
      <EnvironmentHeader
        title={lab.title}
        description={lab.subtitle}
        kicker={`${lab.accentLabel} · ${lab.frequencyOrBus}`}
        statusText={
          sessionSnapshot
            ? `Session ${sessionSnapshot.lifecycleState.toUpperCase()} · Progress ${completionPct}%`
            : `Progress ${completionPct}% · Synthetic Lab`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/protocol-lab">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All Protocol Labs</span>
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/simulation">Engine Console</Link>
            </Button>
          </div>
        }
      />

      <SafetyNotice lab={lab} />

      {lastError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/50 bg-amber-950/20 px-4 py-3 text-xs text-amber-200 font-mono"
        >
          [{lastError.code}] {lastError.message}
        </div>
      )}

      <Tabs defaultValue="interactive" className="space-y-5">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-card border border-border p-1">
          <TabsTrigger value="interactive">Level 2 · Interactive Lab</TabsTrigger>
          <TabsTrigger value="fundamentals">
            Level 1 · Fundamentals ({completedLessons.length}/{fundamentals.length})
          </TabsTrigger>
          <TabsTrigger value="challenges">Level 3 · Challenges</TabsTrigger>
          <TabsTrigger value="history">History &amp; Console</TabsTrigger>
        </TabsList>

        {/* Level 2: Main Two-Zone Experiment Stage + Configuration + Inspector */}
        <TabsContent value="interactive" className="space-y-5">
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

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Left / Center Stage (60-70%) */}
            <div className="lg:col-span-8 space-y-5">
              {visualizationStage}
              <SimulationConsole logs={logs} />
            </div>

            {/* Right Control & Inspector Deck */}
            <div className="lg:col-span-4 space-y-4">
              {controlsPanel}

              {/* Tablet/Mobile collapsible inspector toggle */}
              <div className="lg:hidden">
                <button
                  type="button"
                  onClick={() => setInspectorOpenMobile((prev) => !prev)}
                  className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                    <span>Protocol Inspector &amp; Device Info</span>
                  </span>
                  {inspectorOpenMobile ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className={cn('space-y-4', inspectorOpenMobile ? 'block' : 'hidden lg:block')}>
                {inspectorPanel}
                <VirtualDevicePanel
                  lab={lab}
                  deviceId={deviceId}
                  compatibility={compatibility}
                  sessionSnapshot={sessionSnapshot}
                  onSelectDevice={onSelectDevice}
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Level 1: Fundamentals */}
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
                      <div className="text-muted-foreground leading-relaxed">{kt.definition}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </TabsContent>

        {/* Level 3: State-Validated Challenges */}
        <TabsContent value="challenges">
          <ChallengePanel
            labId={lab.id}
            moduleState={moduleState}
            onValidated={onChallengeValidated}
          />
        </TabsContent>

        {/* History & Console */}
        <TabsContent value="history" className="grid gap-6 lg:grid-cols-2">
          <ExperimentHistory labId={lab.id} onReplaySeed={onRepeatSeed} />
          <SimulationConsole logs={logs} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
