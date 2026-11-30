'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  HelpCircle,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
} from 'lucide-react';
import {
  ACADEMY_MISSIONS,
  getMissionById,
  MISSION_DOMAIN_LABELS,
} from '@/core/academy/missions';
import type {
  DifficultyLevel,
  MissionDefinition,
  MissionDomain,
  MissionValidationResult,
} from '@/core/academy/types';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { useAcademyMissionSession } from '@/hooks/useAcademyMissionSession';
import { MissionModuleControls } from '@/components/academy/MissionModuleControls';
import { StatusIndicator } from '@/components/academy/StatusBadgeText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function ActiveMissionRunner({
  mission,
  onBack,
}: {
  mission: MissionDefinition;
  onBack: () => void;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const recordMissionAttempt = useAcademyStore((s) => s.recordMissionAttempt);

  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [validationResult, setValidationResult] =
    useState<MissionValidationResult | null>(null);

  const runtime = useAcademyMissionSession({
    targetKind: mission.targetKind,
    moduleId: mission.moduleId,
    deviceId: mission.deviceId,
    onInitialize: mission.initializeWorkspace,
  });

  const missionAttempts = useMemo(
    () => progress.missionAttempts.filter((a) => a.missionId === mission.id),
    [progress.missionAttempts, mission.id],
  );
  const isCompleted = progress.completedMissionIds.includes(mission.id);
  const canRevealSolution = isCompleted || missionAttempts.length >= 1;

  const ctx = runtime.getRuntimeContext();
  // Read live task checks keyed by tickRevision / osRevision / moduleState changes
  const liveTaskStatus = mission.tasks.map((task) => {
    void runtime.tickRevision;
    void runtime.osRevision;
    return {
      task,
      passed: task.check(ctx),
    };
  });

  const handleValidate = () => {
    const result = mission.validate(runtime.getRuntimeContext());
    setValidationResult(result);
    recordMissionAttempt({
      missionId: mission.id,
      passed: result.passed,
      scorePercent: result.scorePercent,
      feedback: result.feedback,
    });
  };

  const handleReset = () => {
    runtime.resetRuntime();
    setValidationResult(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Mission Directory</span>
        </button>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-mono text-muted-foreground">
            {MISSION_DOMAIN_LABELS[mission.domain]} · {mission.difficulty} · ~
            {mission.estimatedMinutes} min est.
          </span>
          <StatusIndicator status={isCompleted ? 'completed' : 'available'} />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-foreground">
              {mission.title}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">{mission.briefing}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Mission</span>
            </Button>
            <Button size="sm" onClick={handleValidate}>
              <Target className="h-3.5 w-3.5" />
              <span>Validate Mission</span>
            </Button>
          </div>
        </div>

        {runtime.errorMessage && (
          <div className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{runtime.errorMessage}</span>
          </div>
        )}

        {validationResult && (
          <div
            className={cn(
              'rounded border px-4 py-3 text-xs space-y-1',
              validationResult.passed
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/50 bg-amber-500/10 text-amber-200',
            )}
          >
            <div className="font-mono font-semibold tabular-nums">
              Validation Result: {validationResult.passed ? 'PASSED' : 'INCOMPLETE'} (
              {validationResult.scorePercent}%)
            </div>
            <div>{validationResult.feedback}</div>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Live Simulator / Virtual OS Workspace */}
        <div className="lg:col-span-8 space-y-4">
          <MissionModuleControls
            targetKind={mission.targetKind}
            moduleId={mission.moduleId}
            labType={mission.labType}
            moduleState={runtime.moduleState}
            triggerModuleAction={runtime.triggerModuleAction}
          />
        </div>

        {/* Right: Ordered Tasks, Rubric, Progressive Hints, History */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400">
              Live Verification Checklist
            </h3>
            <ul className="space-y-2.5 text-xs">
              {liveTaskStatus.map(({ task, passed }) => (
                <li
                  key={task.id}
                  className="flex items-start gap-2 rounded border border-border bg-background/50 p-2.5"
                >
                  {passed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className={passed ? 'font-medium text-emerald-300' : 'font-medium text-foreground'}>
                      {task.title}
                    </div>
                    <div className="text-muted-foreground">{task.detail}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Hints & Post-Attempt Explanation */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono uppercase tracking-wider text-muted-foreground">
                Guidance &amp; Rubric
              </span>
              {revealedHints < mission.hints.length && (
                <button
                  type="button"
                  onClick={() => setRevealedHints((h) => h + 1)}
                  className="inline-flex items-center gap-1 text-sky-300 hover:underline cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Show Hint ({revealedHints}/{mission.hints.length})</span>
                </button>
              )}
            </div>

            {revealedHints > 0 && (
              <div className="space-y-1.5">
                {mission.hints.slice(0, revealedHints).map((hint, idx) => (
                  <div
                    key={idx}
                    className="rounded border border-sky-500/30 bg-sky-500/5 px-2.5 py-1.5 text-slate-200"
                  >
                    Hint {idx + 1}: {hint}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1 border-t border-border pt-2.5">
              <div className="font-mono text-[11px] text-muted-foreground">Scoring Rubric</div>
              {mission.rubric.map((r) => (
                <div key={r.criterion} className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">{r.criterion}</span>
                  <span className="font-mono tabular-nums text-emerald-400">{r.weightPercent}%</span>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-2.5 space-y-2">
              {canRevealSolution ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowSolution((s) => !s)}
                    className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                  >
                    {showSolution ? 'Hide Solution Explanation' : 'View Solution Explanation'}
                  </button>
                  {showSolution && (
                    <p className="text-slate-300 leading-relaxed">{mission.solutionExplanation}</p>
                  )}
                </>
              ) : (
                <p className="text-muted-foreground">
                  Submit at least one validation attempt to unlock the detailed solution explanation.
                </p>
              )}
            </div>

            {missionAttempts.length > 0 && (
              <div className="border-t border-border pt-2.5 space-y-1.5">
                <div className="font-mono text-[11px] text-muted-foreground">
                  Attempt History ({missionAttempts.length})
                </div>
                {missionAttempts.slice(0, 4).map((att, idx) => (
                  <div
                    key={`${att.timestampIso}-${idx}`}
                    className="flex items-center justify-between text-[11px] font-mono tabular-nums"
                  >
                    <span className={att.passed ? 'text-emerald-400' : 'text-amber-300'}>
                      {att.passed ? 'PASS' : 'RETRY'} · {att.scorePercent}%
                    </span>
                    <span className="text-muted-foreground">
                      {att.timestampIso.slice(11, 19)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MissionWorkspaceView({
  initialMissionId,
}: {
  initialMissionId?: string | null;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(
    initialMissionId ?? null,
  );
  const [domainFilter, setDomainFilter] = useState<MissionDomain | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeMission = selectedMissionId ? getMissionById(selectedMissionId) : undefined;
  if (activeMission) {
    return (
      <ActiveMissionRunner
        key={activeMission.id}
        mission={activeMission}
        onBack={() => setSelectedMissionId(null)}
      />
    );
  }

  const filteredMissions = ACADEMY_MISSIONS.filter((m) => {
    if (domainFilter !== 'all' && m.domain !== domainFilter) return false;
    if (difficultyFilter !== 'all' && m.difficulty !== difficultyFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return `${m.title} ${m.summary} ${MISSION_DOMAIN_LABELS[m.domain]}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Interactive Simulator Missions ({ACADEMY_MISSIONS.length})
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Hands-on operational challenges validated deterministically against live SimulationEngine and VirtualOSKernel state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            aria-label="Search Missions"
            type="search"
            placeholder="Search missions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded border border-border bg-card px-2.5 py-1.5 text-foreground placeholder:text-muted-foreground"
          />
          <select
            aria-label="Filter Missions by Domain"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as MissionDomain | 'all')}
            className="rounded border border-border bg-card px-2.5 py-1.5 text-foreground"
          >
            <option value="all">All Domains</option>
            <option value="wireless-protocol">Wireless &amp; Protocol</option>
            <option value="electronics">Electronics</option>
            <option value="linux">Linux</option>
            <option value="networking">Networking</option>
          </select>
          <select
            aria-label="Filter Missions by Difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'all')}
            className="rounded border border-border bg-card px-2.5 py-1.5 text-foreground"
          >
            <option value="all">All Difficulties</option>
            <option value="foundation">Foundation</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredMissions.map((mission) => {
          const done = progress.completedMissionIds.includes(mission.id);
          return (
            <div
              key={mission.id}
              className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-emerald-400">
                    {MISSION_DOMAIN_LABELS[mission.domain]}
                  </span>
                  <StatusIndicator status={done ? 'completed' : 'available'} />
                </div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  {mission.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {mission.summary}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="font-mono text-muted-foreground">
                  {mission.difficulty} · ~{mission.estimatedMinutes} min est.
                </span>
                <Button size="sm" variant={done ? 'secondary' : 'default'} onClick={() => setSelectedMissionId(mission.id)}>
                  <Play className="h-3.5 w-3.5" />
                  <span>{done ? 'Replay' : 'Start Mission'}</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
