'use client';

import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Target, XCircle } from 'lucide-react';
import { getChallengesForLab } from '@/core/protocol-labs/curriculum';
import type { ChallengeDifficulty, ProtocolLabId } from '@/core/protocol-labs/types';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ChallengePanelProps {
  labId: ProtocolLabId;
  moduleState: Record<string, unknown> | null;
  onValidated?: (challengeId: string, passed: boolean, feedback: string) => void;
}

const EMPTY_STRING_LIST: string[] = [];

export function ChallengePanel({ labId, moduleState, onValidated }: ChallengePanelProps) {
  const allChallenges = getChallengesForLab(labId);
  const completedIds = useProtocolProgressStore(
    (state) => state.progress.completedChallenges[labId] ?? EMPTY_STRING_LIST,
  );
  const selectedDifficulty = useProtocolProgressStore(
    (state) => state.progress.selectedDifficulty,
  );
  const setDifficultyFilter = useProtocolProgressStore((state) => state.setDifficultyFilter);
  const markChallengeCompleted = useProtocolProgressStore(
    (state) => state.markChallengeCompleted,
  );

  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, { passed: boolean; message: string }>
  >({});

  const visibleChallenges =
    selectedDifficulty === 'all'
      ? allChallenges
      : allChallenges.filter((c) => c.difficulty === selectedDifficulty);

  const handleValidate = (challengeId: string) => {
    const challenge = allChallenges.find((c) => c.id === challengeId);
    if (!challenge) return;
    if (!moduleState) {
      const msg = 'No active compatible simulation session is initialized for this device.';
      setFeedbackMap((prev) => ({ ...prev, [challengeId]: { passed: false, message: msg } }));
      onValidated?.(challengeId, false, msg);
      return;
    }

    const result = challenge.validate(moduleState);
    setFeedbackMap((prev) => ({
      ...prev,
      [challengeId]: { passed: result.passed, message: result.feedback },
    }));
    if (result.passed) {
      markChallengeCompleted(labId, challengeId);
    }
    onValidated?.(challengeId, result.passed, result.feedback);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center gap-2 text-xs">
          <Target className="h-4 w-4 text-primary shrink-0" />
          <span className="font-medium text-foreground">
            Level 3 Guided Challenges ({completedIds.length}/{allChallenges.length} Validated)
          </span>
        </div>

        <div className="flex items-center gap-1 rounded border border-border bg-background p-0.5 text-xs">
          {(['all', 'beginner', 'intermediate', 'advanced'] as Array<
            ChallengeDifficulty | 'all'
          >).map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setDifficultyFilter(diff)}
              aria-pressed={selectedDifficulty === diff}
              className={cn(
                'px-2.5 py-1 capitalize rounded-xs text-[11px] cursor-pointer transition-colors',
                selectedDifficulty === diff
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {visibleChallenges.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-6 text-center text-xs text-muted-foreground">
          No challenges match the &quot;{selectedDifficulty}&quot; filter.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleChallenges.map((challenge) => {
            const isCompleted = completedIds.includes(challenge.id);
            const result = feedbackMap[challenge.id];

            return (
              <div
                key={challenge.id}
                className={cn(
                  'rounded-lg border bg-card p-5 space-y-3',
                  isCompleted ? 'border-emerald-500/50' : 'border-border',
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-2.5">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground uppercase">
                      <span>{challenge.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isCompleted ? 'text-emerald-400' : 'text-muted-foreground'}>
                        {isCompleted ? 'VALIDATED' : 'IN PROGRESS'}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-semibold text-foreground mt-0.5">
                      {challenge.title}
                    </h4>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isCompleted ? 'secondary' : 'default'}
                    onClick={() => handleValidate(challenge.id)}
                  >
                    Validate Outcome
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Objective: </strong>
                  {challenge.learningObjective}
                </p>

                <ol className="list-decimal list-inside space-y-1 text-xs text-foreground/90">
                  {challenge.instructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>

                <div className="grid sm:grid-cols-2 gap-3 text-[11px] border-t border-border pt-2.5">
                  <div>
                    <span className="text-muted-foreground">Starting Config: </span>
                    <span className="font-mono text-foreground">{challenge.startingConfigSummary}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Expected State: </span>
                    <span className="font-mono text-foreground">{challenge.expectedOutcome}</span>
                  </div>
                </div>

                {result && (
                  <div
                    role="status"
                    className={cn(
                      'rounded-md border px-3 py-2 text-xs flex items-start gap-2',
                      result.passed
                        ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-950/20 text-amber-300',
                    )}
                  >
                    {result.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{result.message}</span>
                  </div>
                )}

                {isCompleted && (
                  <div className="rounded-md border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground flex items-start gap-2">
                    <HelpCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <span className="font-medium text-foreground">Solution Explanation: </span>
                      <span>{challenge.solutionExplanation}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
