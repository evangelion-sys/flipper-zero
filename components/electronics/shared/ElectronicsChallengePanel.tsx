'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Trophy, HelpCircle, PlayCircle, AlertCircle } from 'lucide-react';
import { getElectronicsChallenges } from '@/core/electronics/curriculum';
import type { ElectronicsLabId } from '@/core/electronics/types';
import type { GpioPinState } from '@/core/simulation/types';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ElectronicsChallengePanelProps {
  labId: ElectronicsLabId;
  moduleState: Record<string, unknown> | null;
  gpioPins?: Record<string, GpioPinState>;
  onValidated?: (challengeId: string, passed: boolean, feedback: string) => void;
}

const EMPTY_STRING_LIST: string[] = [];

export function ElectronicsChallengePanel({
  labId,
  moduleState,
  gpioPins,
  onValidated,
}: ElectronicsChallengePanelProps) {
  const challenges = useMemo(() => getElectronicsChallenges(labId), [labId]);
  const difficulty = useProtocolProgressStore((state) => state.progress.selectedDifficulty);
  const setDifficultyFilter = useProtocolProgressStore((state) => state.setDifficultyFilter);
  const completedChallenges = useProtocolProgressStore(
    (state) => state.progress.completedChallenges[labId] ?? EMPTY_STRING_LIST,
  );
  const markChallengeCompleted = useProtocolProgressStore((state) => state.markChallengeCompleted);

  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, { passed: boolean; feedback: string }>
  >({});
  const [expandedHintId, setExpandedHintId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (difficulty === 'all') return challenges;
    return challenges.filter((c) => c.difficulty === difficulty);
  }, [challenges, difficulty]);

  const handleValidate = (challengeId: string) => {
    const ch = challenges.find((item) => item.id === challengeId);
    if (!ch || !moduleState) return;
    const outcome = ch.validate(moduleState, { gpioPins });
    setFeedbackMap((prev) => ({ ...prev, [challengeId]: outcome }));
    if (outcome.passed) {
      markChallengeCompleted(labId, challengeId);
    }
    onValidated?.(challengeId, outcome.passed, outcome.feedback);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Trophy className="h-4 w-4 text-primary shrink-0" />
          <span className="font-medium text-foreground">
            State-Validated Electronics Challenges ({completedChallenges.length}/{challenges.length}{' '}
            solved)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setDifficultyFilter(level)}
              className={cn(
                'rounded px-2.5 py-1 capitalize border transition-colors cursor-pointer whitespace-nowrap',
                difficulty === level
                  ? 'border-primary bg-primary/15 text-foreground'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4">
        {filtered.map((ch) => {
          const isCompleted = completedChallenges.includes(ch.id);
          const result = feedbackMap[ch.id];
          const hintOpen = expandedHintId === ch.id;

          return (
            <div
              key={ch.id}
              className={cn(
                'rounded-lg border bg-card p-5 space-y-3',
                isCompleted ? 'border-emerald-500/50' : 'border-border',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono uppercase text-emerald-400">{ch.difficulty}</span>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Solved
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {ch.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">{ch.learningObjective}</p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  disabled={!moduleState}
                  onClick={() => handleValidate(ch.id)}
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Check Answer</span>
                </Button>
              </div>

              <div className="rounded-md border border-border bg-background/50 p-3 space-y-1.5 text-xs">
                <div className="font-mono text-[11px] uppercase text-muted-foreground">
                  Procedure
                </div>
                <ol className="list-decimal list-inside space-y-1 text-foreground">
                  {ch.instructions.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <div className="pt-1 text-muted-foreground">
                  <span className="font-mono text-foreground">Expected:</span> {ch.expectedOutcome}
                </div>
              </div>

              {result && (
                <div
                  className={cn(
                    'rounded-md border px-3 py-2 text-xs flex items-start gap-2',
                    result.passed
                      ? 'border-emerald-500/50 bg-emerald-950/20 text-emerald-200'
                      : 'border-amber-500/50 bg-amber-950/20 text-amber-200',
                  )}
                >
                  {result.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <span>{result.feedback}</span>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setExpandedHintId(hintOpen ? null : ch.id)}
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{hintOpen ? 'Hide Explanation' : 'Show Solution Explanation'}</span>
                </button>
                {hintOpen && (
                  <p className="mt-2 rounded border border-border bg-background/60 p-3 text-xs text-muted-foreground leading-relaxed">
                    {ch.solutionExplanation}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
