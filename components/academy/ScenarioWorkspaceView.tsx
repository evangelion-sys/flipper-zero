'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FlaskConical,
  GitBranch,
  HelpCircle,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { ACADEMY_SCENARIOS, getScenarioById } from '@/core/academy/scenarios';
import type { ScenarioDefinition } from '@/core/academy/types';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { useAcademyMissionSession } from '@/hooks/useAcademyMissionSession';
import { MissionModuleControls } from '@/components/academy/MissionModuleControls';
import { StatusIndicator } from '@/components/academy/StatusBadgeText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function ActiveScenarioRunner({
  scenario,
  onBack,
}: {
  scenario: ScenarioDefinition;
  onBack: () => void;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const markScenarioStepCompleted = useAcademyStore((s) => s.markScenarioStepCompleted);
  const resetScenarioProgress = useAcademyStore((s) => s.resetScenarioProgress);

  const completedSteps = progress.scenarioCompletedSteps[scenario.id] ?? [];
  const firstPendingIdx = scenario.steps.findIndex((s) => !completedSteps.includes(s.id));
  const [stepIdx, setStepIdx] = useState<number>(firstPendingIdx >= 0 ? firstPendingIdx : 0);
  const [stepFeedback, setStepFeedback] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);
  const [showHint, setShowHint] = useState(false);

  const currentStep = scenario.steps[stepIdx] ?? scenario.steps[0];

  const runtime = useAcademyMissionSession({
    targetKind: currentStep.targetKind,
    moduleId: currentStep.moduleId,
    deviceId: currentStep.deviceId,
    onInitialize: currentStep.prepareStep,
  });

  const handleValidateStep = () => {
    const res = currentStep.validateStep(runtime.getRuntimeContext());
    setStepFeedback({ passed: res.passed, message: res.feedback });
    if (res.passed) {
      markScenarioStepCompleted(scenario.id, currentStep.id);
    }
  };

  const handleResetScenario = () => {
    resetScenarioProgress(scenario.id);
    setStepIdx(0);
    setStepFeedback(null);
    runtime.resetRuntime();
  };

  const scenarioComplete = progress.completedScenarioIds.includes(scenario.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Scenarios</span>
        </button>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono text-muted-foreground">
            {scenario.difficulty} · ~{scenario.estimatedMinutes} min est.
          </span>
          <StatusIndicator status={scenarioComplete ? 'completed' : 'in-progress'} />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {scenario.title}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">{scenario.summary}</p>
            <p className="text-[11px] font-mono text-slate-400">{scenario.safetyBoundary}</p>
          </div>

          <Button size="sm" variant="outline" onClick={handleResetScenario}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Scenario</span>
          </Button>
        </div>

        {/* Ordered Scenario Step Strip */}
        <div className="grid gap-2 sm:grid-cols-4 border-t border-border pt-3">
          {scenario.steps.map((step, idx) => {
            const done = completedSteps.includes(step.id);
            const active = idx === stepIdx;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  setStepIdx(idx);
                  setStepFeedback(null);
                  setShowHint(false);
                }}
                className={cn(
                  'rounded border p-2.5 text-left text-xs cursor-pointer transition-colors space-y-1',
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : 'border-border bg-background/60 hover:border-slate-700',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Step {idx + 1}
                  </span>
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </div>
                <div className="font-medium text-foreground truncate">{step.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MissionModuleControls
            targetKind={currentStep.targetKind}
            moduleId={currentStep.moduleId}
            labType={currentStep.labType}
            moduleState={runtime.moduleState}
            triggerModuleAction={runtime.triggerModuleAction}
          />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
            <div className="font-mono text-emerald-400 uppercase tracking-wider">
              {currentStep.title}
            </div>
            <p className="text-slate-300 leading-relaxed">{currentStep.description}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button size="sm" onClick={handleValidateStep}>
                <Target className="h-3.5 w-3.5" />
                <span>Validate Step</span>
              </Button>
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1 text-sky-300 hover:underline cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
              </button>
            </div>

            {showHint && (
              <div className="rounded border border-sky-500/30 bg-sky-500/5 px-2.5 py-1.5 text-slate-200">
                {currentStep.hint}
              </div>
            )}

            {stepFeedback && (
              <div
                className={cn(
                  'rounded border px-3 py-2',
                  stepFeedback.passed
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300',
                )}
              >
                {stepFeedback.message}
              </div>
            )}

            {completedSteps.includes(currentStep.id) && stepIdx < scenario.steps.length - 1 && (
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setStepIdx((i) => i + 1);
                  setStepFeedback(null);
                  setShowHint(false);
                }}
              >
                <span>Proceed to Step {stepIdx + 2}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ScenarioWorkspaceView() {
  const progress = useAcademyStore((s) => s.progress);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const active = selectedId ? getScenarioById(selectedId) : undefined;

  if (active) {
    return (
      <ActiveScenarioRunner
        key={active.id}
        scenario={active}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Multi-Step Scenario Orchestrations
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Sequential cross-module investigations coordinating real simulation engines and Flipper One Virtual OS state.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/scenarios">
              <GitBranch className="h-3.5 w-3.5" />
              <span>Phase 9 Advanced Scenarios (A–F)</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/sandbox">
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Isolated Sandbox</span>
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {ACADEMY_SCENARIOS.map((sc) => {
          const done = progress.completedScenarioIds.includes(sc.id);
          const doneSteps = progress.scenarioCompletedSteps[sc.id]?.length ?? 0;
          return (
            <div
              key={sc.id}
              className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400">
                    {sc.steps.length} Sequential Steps · ~{sc.estimatedMinutes} min est.
                  </span>
                  <StatusIndicator
                    status={done ? 'completed' : doneSteps > 0 ? 'in-progress' : 'not-started'}
                  />
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">{sc.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{sc.summary}</p>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="font-mono text-muted-foreground tabular-nums">
                  {doneSteps}/{sc.steps.length} steps validated
                </span>
                <Button size="sm" variant={done ? 'secondary' : 'default'} onClick={() => setSelectedId(sc.id)}>
                  <Play className="h-3.5 w-3.5" />
                  <span>{done ? 'Review Scenario' : 'Launch Scenario'}</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
