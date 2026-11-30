'use client';

import React, { useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import type { ChallengeDifficulty } from '@/core/protocol-labs/types';
import {
  VIRTUAL_OS_CHALLENGES,
  VIRTUAL_OS_LESSONS,
} from '@/core/virtual-os/curriculum/VirtualOSCurriculum';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { getSharedVirtualOSKernel, useVirtualOSStore } from '@/stores/useVirtualOSStore';

export function VirtualOSAcademyPanel() {
  const revision = useVirtualOSStore((s) => s.revision);
  const resetVirtualOS = useVirtualOSStore((s) => s.resetVirtualOS);
  const progress = useProtocolProgressStore((s) => s.progress);
  const markLessonCompleted = useProtocolProgressStore((s) => s.markLessonCompleted);
  const markChallengeCompleted = useProtocolProgressStore((s) => s.markChallengeCompleted);
  const recordExperiment = useProtocolProgressStore((s) => s.recordExperiment);
  const getNetworkOSCompletionPercent = useProtocolProgressStore(
    (s) => s.getNetworkOSCompletionPercent,
  );

  const [difficulty, setDifficulty] = useState<'all' | ChallengeDifficulty>('all');
  const [feedbackByChallenge, setFeedbackByChallenge] = useState<
    Record<string, { passed: boolean; message: string }>
  >({});

  const kernel = getSharedVirtualOSKernel();
  void revision;

  const completedLessons = progress.completedLessons['network-os'] ?? [];
  const completedChallenges = progress.completedChallenges['network-os'] ?? [];
  const completionPercent = getNetworkOSCompletionPercent();

  const visibleChallenges = VIRTUAL_OS_CHALLENGES.filter(
    (c) => difficulty === 'all' || c.difficulty === difficulty,
  );

  const handleValidate = (challengeId: string) => {
    const challenge = VIRTUAL_OS_CHALLENGES.find((c) => c.id === challengeId);
    if (!challenge) return;
    const result = challenge.validate(kernel);
    setFeedbackByChallenge((prev) => ({
      ...prev,
      [challengeId]: { passed: result.passed, message: result.feedback },
    }));
    if (result.passed) {
      markChallengeCompleted('network-os', challenge.id);
    }
    recordExperiment({
      labId: 'network-os',
      deviceId: 'flipper-one',
      seed: 1337,
      actionSummary: `Challenge ${challenge.title}: ${result.passed ? 'PASSED' : 'INCOMPLETE'}`,
      configSnapshot: { challengeId: challenge.id, passed: result.passed },
    });
  };

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0D1218] p-4">
        <div>
          <h2 className="text-base font-medium">Linux & Network Engineering Academy</h2>
          <p className="text-xs text-slate-400">
            Hands-on challenges validated directly against your live Flipper One Virtual OS and Network Studio state.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right tabular-nums">
            <div className="text-xs text-slate-400">Module Mastery</div>
            <div className="text-lg font-semibold text-emerald-400">{completionPercent}%</div>
          </div>
          <button
            type="button"
            onClick={resetVirtualOS}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset OS State
          </button>
        </div>
      </div>

      {/* Lessons */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
          <BookOpen className="h-4 w-4 text-emerald-400" />
          <span>Core Concepts ({completedLessons.length}/{VIRTUAL_OS_LESSONS.length})</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {VIRTUAL_OS_LESSONS.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            return (
              <div
                key={lesson.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1218] p-4 space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-emerald-400 uppercase">
                    Virtual OS &amp; Networking
                  </div>
                  <h3 className="text-sm font-medium text-slate-100">{lesson.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{lesson.summary}</p>
                  <ul className="space-y-1 text-[11px] text-slate-400 list-disc pl-4">
                    {lesson.keyTakeaways.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => markLessonCompleted('network-os', lesson.id)}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium ${
                    done
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {done ? 'Concept Reviewed' : 'Mark Reviewed'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive State-Validated Challenges */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            <span>
              Practical Challenges ({completedChallenges.length}/{VIRTUAL_OS_CHALLENGES.length})
            </span>
          </div>
          <div className="flex gap-1.5">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`rounded px-2.5 py-1 text-xs capitalize ${
                  difficulty === level
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleChallenges.map((challenge) => {
            const isCompleted = completedChallenges.includes(challenge.id);
            const fb = feedbackByChallenge[challenge.id];
            return (
              <div
                key={challenge.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D1218] p-4 space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-emerald-400 uppercase">
                      {challenge.difficulty} · Flipper One OS
                    </span>
                    {isCompleted && (
                      <span className="font-medium text-emerald-400">Completed</span>
                    )}
                  </div>
                  <h3 className="text-sm font-medium text-slate-100">{challenge.title}</h3>
                  <p className="text-xs text-slate-300">{challenge.objective}</p>
                  <div className="flex items-start gap-1 text-[11px] text-slate-400">
                    <HelpCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-500" />
                    <span>{challenge.steps.join(' ')}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {fb && (
                    <div
                      className={`rounded border px-2.5 py-1.5 text-[11px] ${
                        fb.passed
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                      }`}
                    >
                      {fb.message}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleValidate(challenge.id)}
                    className="w-full rounded bg-emerald-600 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    Validate Against Live OS State
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
