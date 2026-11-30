'use client';

import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  evaluateAchievements,
  getOverallAcademySummary,
} from '@/core/academy/progression';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ProgressAchievementsView() {
  const progress = useAcademyStore((s) => s.progress);
  const setDirection = useAcademyStore((s) => s.setDirection);
  const resetAcademyProgress = useAcademyStore((s) => s.resetAcademyProgress);

  const [confirmingReset, setConfirmingReset] = useState(false);

  const summary = getOverallAcademySummary(progress);
  const achievements = evaluateAchievements(progress);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Learning Progress &amp; Achievements
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Derived strictly from persisted local lessons, validated simulator missions, assessments, and recorded active days.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex items-center rounded border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setDirection('ltr')}
              className={cn(
                'px-2.5 py-1 rounded text-xs font-mono cursor-pointer',
                progress.preferredDir === 'ltr'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-muted-foreground',
              )}
            >
              LTR
            </button>
            <button
              type="button"
              onClick={() => setDirection('rtl')}
              className={cn(
                'px-2.5 py-1 rounded text-xs font-mono cursor-pointer',
                progress.preferredDir === 'rtl'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-muted-foreground',
              )}
            >
              RTL
            </button>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmingReset(true)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Local Progress</span>
          </Button>
        </div>
      </div>

      {confirmingReset && (
        <div className="rounded-lg border border-rose-500/50 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-rose-200">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              Confirm clearing all local Academy lessons, missions, assessments, scenarios, and bookmarks?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setConfirmingReset(false)}>
              <span>Cancel</span>
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                resetAcademyProgress();
                setConfirmingReset(false);
              }}
            >
              <span>Confirm Reset</span>
            </Button>
          </div>
        </div>
      )}

      {/* Real Numerical Progress Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-xs">
        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="text-muted-foreground">Overall Academy Progress</div>
          <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
            {summary.overallCompletionPercent}%
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="text-muted-foreground">Lessons Completed</div>
          <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
            {summary.lessonsCompleted}/{summary.lessonsTotal}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="text-muted-foreground">Missions Validated</div>
          <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
            {summary.missionsCompleted}/{summary.missionsTotal}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="text-muted-foreground">Assessments Passed</div>
          <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
            {summary.assessmentsPassed}/{summary.assessmentsTotal}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="text-muted-foreground">Recorded Activity Streak</div>
          <div className="text-2xl font-mono font-semibold text-emerald-400 tabular-nums">
            {summary.streakDays} {summary.streakDays === 1 ? 'day' : 'days'}
          </div>
        </div>
      </div>

      {/* Domain Breakdown */}
      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <h3 className="font-display text-base font-semibold text-foreground">
          Practical Mission Domain Breakdown
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {summary.domainBreakdown.map((item) => (
            <div key={item.domain} className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-mono tabular-nums">
                <span className="text-foreground">{item.label}</span>
                <span className="text-muted-foreground">
                  {item.completed}/{item.total} ({item.percent}%)
                </span>
              </div>
              <div className="h-2 rounded-sm bg-background border border-border overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
            <Award className="h-4 w-4 text-emerald-400" />
            <span>Achievements ({unlockedCount}/{achievements.length} unlocked)</span>
          </h3>
          <span className="font-mono text-muted-foreground">
            Earned strictly via verified actions
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {achievements.map(({ achievement, unlocked }) => (
            <div
              key={achievement.id}
              className={cn(
                'rounded-lg border p-4 space-y-2 text-xs',
                unlocked
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-border bg-card opacity-85',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase text-muted-foreground">
                  {achievement.category}
                </span>
                {unlocked ? (
                  <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Unlocked</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-mono text-slate-400">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Locked</span>
                  </span>
                )}
              </div>
              <div className="font-display text-sm font-semibold text-foreground">
                {achievement.title}
              </div>
              <p className="text-muted-foreground leading-relaxed">{achievement.description}</p>
              <div className="border-t border-border pt-2 font-mono text-[11px] text-slate-400">
                Criteria: {achievement.criteriaSummary}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
