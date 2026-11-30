'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  ACADEMY_ASSESSMENTS,
  evaluateAssessment,
  getAssessmentById,
} from '@/core/academy/assessments';
import type {
  AssessmentDefinition,
  AssessmentEvaluationResult,
  AssessmentQuestion,
  AssessmentResponseMap,
} from '@/core/academy/types';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { StatusIndicator } from '@/components/academy/StatusBadgeText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function buildInitialResponses(assessment: AssessmentDefinition): AssessmentResponseMap {
  const init: AssessmentResponseMap = {};
  for (const q of assessment.questions) {
    if (q.type === 'ordering') {
      // Deterministic reversed starter order so user explicitly orders items
      init[q.id] = [...q.steps].reverse().map((s) => s.id);
    } else if (q.type === 'multiple-select') {
      init[q.id] = [];
    } else if (q.type === 'matching') {
      init[q.id] = {};
    }
  }
  return init;
}

function ActiveAssessmentRunner({
  assessment,
  onBack,
}: {
  assessment: AssessmentDefinition;
  onBack: () => void;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const recordAssessmentAttempt = useAcademyStore((s) => s.recordAssessmentAttempt);

  const [responses, setResponses] = useState<AssessmentResponseMap>(() =>
    buildInitialResponses(assessment),
  );
  const [result, setResult] = useState<AssessmentEvaluationResult | null>(null);

  const attempts = progress.assessmentAttempts.filter(
    (a) => a.assessmentId === assessment.id,
  );

  const setSingle = (qId: string, val: string | boolean) => {
    if (result) return;
    setResponses((prev) => ({ ...prev, [qId]: val }));
  };

  const toggleMulti = (qId: string, optId: string) => {
    if (result) return;
    setResponses((prev) => {
      const current = Array.isArray(prev[qId]) ? (prev[qId] as string[]) : [];
      const next = current.includes(optId)
        ? current.filter((id) => id !== optId)
        : [...current, optId];
      return { ...prev, [qId]: next };
    });
  };

  const setMatch = (qId: string, pairId: string, rightVal: string) => {
    if (result) return;
    setResponses((prev) => {
      const current =
        prev[qId] && typeof prev[qId] === 'object' && !Array.isArray(prev[qId])
          ? (prev[qId] as Record<string, string>)
          : {};
      return {
        ...prev,
        [qId]: { ...current, [pairId]: rightVal },
      };
    });
  };

  const moveOrderStep = (qId: string, index: number, direction: -1 | 1) => {
    if (result) return;
    setResponses((prev) => {
      const arr = Array.isArray(prev[qId]) ? [...(prev[qId] as string[])] : [];
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= arr.length) return prev;
      const tmp = arr[index];
      arr[index] = arr[nextIdx];
      arr[nextIdx] = tmp;
      return { ...prev, [qId]: arr };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const evalRes = evaluateAssessment(assessment, responses);
    setResult(evalRes);
    recordAssessmentAttempt({
      assessmentId: assessment.id,
      passed: evalRes.passed,
      scorePercent: evalRes.scorePercent,
    });
  };

  const handleRetry = () => {
    setResponses(buildInitialResponses(assessment));
    setResult(null);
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
          <span>Back to Assessments</span>
        </button>

        <div className="text-xs font-mono text-muted-foreground">
          Passing Threshold: {assessment.passingScorePercent}% · ~{assessment.estimatedMinutes} min est.
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-2">
        <h2 className="font-display text-xl font-semibold text-foreground">
          {assessment.title}
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">{assessment.description}</p>
      </div>

      {result && (
        <div
          className={cn(
            'rounded-lg border p-5 flex flex-wrap items-center justify-between gap-4',
            result.passed
              ? 'border-emerald-500/50 bg-emerald-500/10'
              : 'border-amber-500/50 bg-amber-500/10',
          )}
        >
          <div className="space-y-1">
            <div className="font-mono text-sm font-semibold tabular-nums text-foreground">
              {result.passed ? 'ASSESSMENT PASSED' : 'REVIEW NEEDED'} · {result.scorePercent}% (
              {result.earnedPoints}/{result.maxPoints} pts)
            </div>
            <p className="text-xs text-slate-300">
              Review item-by-item explanations below or retry to improve understanding.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={handleRetry}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retry Assessment</span>
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {assessment.questions.map((q: AssessmentQuestion, idx: number) => {
          const detail = result?.details.find((d) => d.questionId === q.id);
          return (
            <div
              key={q.id}
              className="rounded-lg border border-border bg-card p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-emerald-400">
                  Question {idx + 1} · {q.type} · {q.points} pts
                </span>
                {detail && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-mono tabular-nums',
                      detail.correct ? 'text-emerald-400' : 'text-rose-400',
                    )}
                  >
                    {detail.correct ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {detail.earnedPoints}/{detail.maxPoints} pts
                    </span>
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-foreground">{q.prompt}</p>

              {(q.type === 'multiple-choice' || q.type === 'scenario') && (
                <div className="space-y-2">
                  {q.options.map((opt) => (
                    <label
                      key={opt.id}
                      className="flex items-start gap-2.5 rounded border border-border bg-background/60 px-3 py-2 text-xs cursor-pointer"
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt.id}
                        disabled={Boolean(result)}
                        checked={responses[q.id] === opt.id}
                        onChange={() => setSingle(q.id, opt.id)}
                        className="mt-0.5 accent-emerald-500"
                      />
                      <span className="text-slate-200">{opt.label}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'multiple-select' && (
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const selectedList = Array.isArray(responses[q.id])
                      ? (responses[q.id] as string[])
                      : [];
                    return (
                      <label
                        key={opt.id}
                        className="flex items-start gap-2.5 rounded border border-border bg-background/60 px-3 py-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          disabled={Boolean(result)}
                          checked={selectedList.includes(opt.id)}
                          onChange={() => toggleMulti(q.id, opt.id)}
                          className="mt-0.5 accent-emerald-500"
                        />
                        <span className="text-slate-200">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {q.type === 'true-false' && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {[
                    { label: 'True', val: true },
                    { label: 'False', val: false },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex items-center gap-2 rounded border border-border bg-background/60 px-3 py-2 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name={q.id}
                        disabled={Boolean(result)}
                        checked={responses[q.id] === item.val}
                        onChange={() => setSingle(q.id, item.val)}
                        className="accent-emerald-500"
                      />
                      <span className="text-slate-200">{item.label}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'matching' && (
                <div className="space-y-2.5 text-xs">
                  {q.pairs.map((pair) => {
                    const currentMap =
                      responses[q.id] &&
                      typeof responses[q.id] === 'object' &&
                      !Array.isArray(responses[q.id])
                        ? (responses[q.id] as Record<string, string>)
                        : {};
                    return (
                      <div
                        key={pair.id}
                        className="grid gap-2 sm:grid-cols-2 items-center rounded border border-border bg-background/60 p-2.5"
                      >
                        <span className="font-mono text-foreground">{pair.left}</span>
                        <select
                          aria-label={`Match ${pair.left}`}
                          disabled={Boolean(result)}
                          value={currentMap[pair.id] ?? ''}
                          onChange={(e) => setMatch(q.id, pair.id, e.target.value)}
                          className="rounded border border-border bg-card px-2 py-1.5 text-slate-200"
                        >
                          <option value="">Select matching concept...</option>
                          {q.pairs.map((choice) => (
                            <option key={choice.id} value={choice.right}>
                              {choice.right}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type === 'ordering' && (
                <div className="space-y-2 text-xs">
                  {(Array.isArray(responses[q.id]) ? (responses[q.id] as string[]) : []).map(
                    (stepId, stepPos, arr) => {
                      const stepObj = q.steps.find((s) => s.id === stepId);
                      return (
                        <div
                          key={stepId}
                          className="flex items-center justify-between gap-2 rounded border border-border bg-background/60 px-3 py-2"
                        >
                          <span className="text-slate-200">
                            <span className="font-mono text-emerald-400 mr-2">
                              {stepPos + 1}.
                            </span>
                            {stepObj?.label}
                          </span>
                          {!result && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Move step ${stepPos + 1} up`}
                                disabled={stepPos === 0}
                                onClick={() => moveOrderStep(q.id, stepPos, -1)}
                                className="rounded border border-border p-1 hover:bg-secondary disabled:opacity-40 cursor-pointer"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Move step ${stepPos + 1} down`}
                                disabled={stepPos === arr.length - 1}
                                onClick={() => moveOrderStep(q.id, stepPos, 1)}
                                className="rounded border border-border p-1 hover:bg-secondary disabled:opacity-40 cursor-pointer"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    },
                  )}
                </div>
              )}

              {q.type === 'short-answer' && (
                <div className="space-y-1.5 text-xs">
                  <input
                    aria-label={q.prompt}
                    disabled={Boolean(result)}
                    value={typeof responses[q.id] === 'string' ? (responses[q.id] as string) : ''}
                    onChange={(e) => setSingle(q.id, e.target.value)}
                    placeholder="Enter short technical answer..."
                    className="w-full rounded border border-border bg-background px-3 py-2 font-mono text-foreground"
                  />
                  <div className="text-[11px] font-mono text-muted-foreground">
                    Grading Rule: {q.gradingMethodLabel}
                  </div>
                </div>
              )}

              {detail && (
                <div className="rounded border border-border bg-background/80 px-3 py-2 text-xs text-slate-300">
                  <span className="font-mono text-emerald-400">Explanation:</span>{' '}
                  {detail.explanation}
                  {q.type === 'short-answer' && (
                    <span className="block mt-1 font-mono text-slate-400">
                      Expected reference: {q.sampleExpectedAnswer}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!result && (
          <Button type="submit">
            <ClipboardCheck className="h-4 w-4" />
            <span>Submit Assessment</span>
          </Button>
        )}
      </form>

      {attempts.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4 space-y-2 text-xs">
          <div className="font-mono text-muted-foreground">Recorded Assessment Attempts</div>
          {attempts.slice(0, 5).map((att, idx) => (
            <div key={`${att.timestampIso}-${idx}`} className="flex justify-between font-mono tabular-nums">
              <span className={att.passed ? 'text-emerald-400' : 'text-amber-300'}>
                {att.passed ? 'PASSED' : 'INCOMPLETE'} · {att.scorePercent}%
              </span>
              <span className="text-muted-foreground">{att.timestampIso.slice(0, 10)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AssessmentRunnerView({
  initialAssessmentId,
}: {
  initialAssessmentId?: string | null;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const [selectedId, setSelectedId] = useState<string | null>(initialAssessmentId ?? null);

  const active = selectedId ? getAssessmentById(selectedId) : undefined;
  if (active) {
    return (
      <ActiveAssessmentRunner
        key={active.id}
        assessment={active}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <h2 className="font-display text-xl font-semibold text-foreground">
          Knowledge Checks &amp; Assessments
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Multi-format engineering assessments evaluating hardware, RF, contactless protocols, electronics, Linux, and networking.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ACADEMY_ASSESSMENTS.map((assess) => {
          const attempts = progress.assessmentAttempts.filter(
            (a) => a.assessmentId === assess.id,
          );
          const best = attempts.reduce((max, a) => Math.max(max, a.scorePercent), 0);
          const passed = attempts.some((a) => a.passed);

          return (
            <div
              key={assess.id}
              className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400">
                    {assess.questions.length} items · ~{assess.estimatedMinutes} min est.
                  </span>
                  <StatusIndicator
                    status={
                      passed
                        ? 'completed'
                        : attempts.length > 0
                          ? 'in-progress'
                          : 'not-started'
                    }
                  />
                </div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  {assess.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {assess.description}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="font-mono text-muted-foreground tabular-nums">
                  {attempts.length > 0 ? `Best: ${best}%` : `Pass >= ${assess.passingScorePercent}%`}
                </span>
                <Button size="sm" variant={passed ? 'secondary' : 'default'} onClick={() => setSelectedId(assess.id)}>
                  <span>{passed ? 'Retake' : 'Start Assessment'}</span>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
