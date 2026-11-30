'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bluetooth,
  CheckCircle2,
  Cpu,
  KeyRound,
  Lightbulb,
  Nfc,
  Radio,
  RotateCcw,
  ShieldCheck,
  Waves,
} from 'lucide-react';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { Button } from '@/components/ui/button';
import { PROTOCOL_LABS_METADATA } from '@/core/protocol-labs/metadata';
import { LAB_CHALLENGES, LAB_FUNDAMENTALS } from '@/core/protocol-labs/curriculum';
import type { ChallengeDifficulty, ProtocolLabId } from '@/core/protocol-labs/types';
import { getDeviceProfile } from '@/core/devices/profiles';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { cn } from '@/lib/utils';

const LAB_ICONS: Record<ProtocolLabId, React.ComponentType<{ className?: string }>> = {
  subghz: Radio,
  nfc: Nfc,
  rfid: Waves,
  infrared: Lightbulb,
  ibutton: KeyRound,
  ble: Bluetooth,
};

const DIFFICULTY_OPTIONS: Array<{ value: ChallengeDifficulty | 'all'; label: string }> = [
  { value: 'all', label: 'All Levels' },
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

export function ProtocolLabDirectoryView() {
  const selectedDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);

  const progress = useProtocolProgressStore((state) => state.progress);
  const hydrateProgress = useProtocolProgressStore((state) => state.hydrateProgress);
  const setDifficultyFilter = useProtocolProgressStore((state) => state.setDifficultyFilter);
  const resetAllProgress = useProtocolProgressStore((state) => state.resetAllProgress);
  const getLabCompletionPercent = useProtocolProgressStore(
    (state) => state.getLabCompletionPercent,
  );
  const getOverallCompletionPercent = useProtocolProgressStore(
    (state) => state.getOverallCompletionPercent,
  );

  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    hydrateProgress();
  }, [hydrateProgress]);

  const activeDevice = getDeviceProfile(selectedDeviceId);
  const overallPct = getOverallCompletionPercent();
  const totalChallengesDone = Object.values(progress.completedChallenges).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const totalLessonsDone = Object.values(progress.completedLessons).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  const totalLessonsAvailable = Object.values(LAB_FUNDAMENTALS).reduce(
    (sum, list) => sum + list.length,
    0,
  );

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Protocol Education Laboratories"
        description="Six interactive signal and protocol laboratories powered by the central SimulationEngine using strictly synthetic fixtures and fictional identifiers."
        kicker="Phase 5 · Signal & Protocol Simulation"
        statusText={`Overall Progress ${overallPct}% · ${totalChallengesDone}/${LAB_CHALLENGES.length} Challenges`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={selectedDeviceId === 'flipper-zero' ? 'default' : 'outline'}
              onClick={() => setSelectedDeviceId('flipper-zero')}
            >
              Flipper Zero
            </Button>
            <Button
              type="button"
              size="sm"
              variant={selectedDeviceId === 'flipper-one' ? 'default' : 'outline'}
              onClick={() => setSelectedDeviceId('flipper-one')}
            >
              Flipper One
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/simulation">Engine Console</Link>
            </Button>
          </div>
        }
      />

      {/* Educational safety & synthetic boundary banner */}
      <section
        aria-label="Protocol laboratory educational safety boundary"
        className="rounded-lg border border-emerald-500/35 bg-emerald-950/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-foreground">
              Strict Synthetic Simulation Boundary
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Every experiment uses deterministic browser math and fictional IDs. No physical RF,
              NFC, 125 kHz RFID, Infrared, 1-Wire, or Web Bluetooth radios are ever accessed.
            </p>
          </div>
        </div>
        <span className="font-mono text-emerald-400 whitespace-nowrap shrink-0">
          syntheticOnly: true
        </span>
      </section>

      {/* Progress summary, difficulty filter & local storage reset */}
      <section
        aria-label="Protocol progress summary"
        className="rounded-lg border border-border bg-card p-5 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
            <div>
              <div className="text-xs text-muted-foreground">Overall Mastery</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-emerald-400">
                {overallPct}%
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Fundamentals</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
                {totalLessonsDone}/{totalLessonsAvailable}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Verified Challenges</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
                {totalChallengesDone}/{LAB_CHALLENGES.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Milestones</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
                {progress.unlockedMilestones.length}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="directory-difficulty" className="text-xs text-muted-foreground">
              Challenge Filter:
            </label>
            <select
              id="directory-difficulty"
              value={progress.selectedDifficulty}
              onChange={(e) =>
                setDifficultyFilter(e.target.value as ChallengeDifficulty | 'all')
              }
              className="h-8 rounded border border-border bg-background px-2.5 text-xs text-foreground"
            >
              {DIFFICULTY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {!confirmReset ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Progress</span>
              </Button>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                  }}
                >
                  Confirm Reset
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Visual overall progress bar */}
        <div className="h-2 w-full rounded-full bg-background border border-border overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${overallPct}%` }}
          />
        </div>

        {progress.unlockedMilestones.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <Award className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="text-muted-foreground">Unlocked Milestones:</span>
            {progress.unlockedMilestones.map((milestone) => (
              <span
                key={milestone}
                className="font-mono rounded border border-emerald-500/40 bg-emerald-950/25 px-2 py-0.5 text-emerald-300"
              >
                {milestone}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Six Interactive Protocol Laboratories Grid */}
      <section aria-label="Six interactive protocol laboratories" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PROTOCOL_LABS_METADATA.map((lab) => {
          const Icon = LAB_ICONS[lab.id];
          const labPct = getLabCompletionPercent(lab.id);
          const lessonsCount = LAB_FUNDAMENTALS[lab.id]?.length ?? 0;
          const lessonsDone = (progress.completedLessons[lab.id] ?? []).length;
          const challengesForLab = LAB_CHALLENGES.filter((c) => c.labId === lab.id);
          const challengesDone = (progress.completedChallenges[lab.id] ?? []).length;

          const deviceSupportsLab =
            lab.requiredCapabilities.every((cap) => activeDevice.capabilityIds.includes(cap)) ||
            Boolean(
              lab.capabilityAlternatives?.some((cap) =>
                activeDevice.capabilityIds.includes(cap),
              ),
            );

          return (
            <div
              key={lab.id}
              className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-primary font-mono">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{lab.shortTitle}</span>
                  </div>
                  <span
                    className={cn(
                      'font-mono flex items-center gap-1',
                      deviceSupportsLab ? 'text-emerald-400' : 'text-amber-400',
                    )}
                  >
                    <Cpu className="h-3 w-3" />
                    {deviceSupportsLab
                      ? `${activeDevice.name} Compatible`
                      : `${activeDevice.name}: Missing Cap`}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    {lab.title}
                  </h2>
                  <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                    {lab.frequencyOrBus}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {lab.subtitle}
                </p>

                <div className="rounded border border-border bg-background/50 p-2.5 text-[11px] text-muted-foreground space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span>Engine Module</span>
                    <span className="text-foreground">{lab.moduleId}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono">
                    <span>Required Capability</span>
                    <span className="text-emerald-400">
                      {lab.requiredCapabilities.join(', ')}
                      {lab.capabilityAlternatives?.length
                        ? ` | ${lab.capabilityAlternatives.join(', ')}`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Lessons {lessonsDone}/{lessonsCount} · Challenges {challengesDone}/
                    {challengesForLab.length}
                  </span>
                  <span className="font-mono tabular-nums text-foreground flex items-center gap-1">
                    {labPct === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                    {labPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-background border border-border overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${labPct}%` }}
                  />
                </div>
                <Button asChild className="w-full" size="sm">
                  <Link href={`/protocol-lab/${lab.slug}`}>
                    <span>Launch {lab.shortTitle} Lab</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Recent synthetic experiments */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
          <h2 className="font-display text-base font-semibold text-foreground">
            Recent Synthetic Experiment Runs
          </h2>
          <span className="text-xs font-mono text-muted-foreground">
            {progress.history.length} saved locally
          </span>
        </div>
        {progress.history.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No synthetic experiments recorded yet. Open any laboratory above and run an experiment
            to log deterministic seeds and summaries locally.
          </p>
        ) : (
          <div className="divide-y divide-border text-xs">
            {progress.history.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-emerald-400 uppercase">{item.labId}</span>
                  <span className="text-foreground truncate">{item.actionSummary}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground shrink-0">
                  <span>seed:{item.seed}</span>
                  <span>{item.deviceId}</span>
                  <Link
                    href={`/protocol-lab/${item.labId}`}
                    className="text-primary hover:underline"
                  >
                    Open Lab
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
