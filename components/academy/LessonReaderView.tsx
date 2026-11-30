'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Lock,
} from 'lucide-react';
import {
  ACADEMY_LESSONS,
  getLessonById,
  getLessonStatus,
  getMissingPrerequisitesForLesson,
  getPathById,
} from '@/core/academy/curriculumPaths';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { StatusIndicator } from '@/components/academy/StatusBadgeText';
import { VisualDiagramPanel } from '@/components/academy/VisualDiagramPanel';
import { Button } from '@/components/ui/button';

export function LessonReaderView({
  lessonId,
  onBackToPaths,
  onSelectLesson,
}: {
  lessonId: string;
  onBackToPaths: () => void;
  onSelectLesson: (id: string) => void;
}) {
  const lesson = getLessonById(lessonId);

  if (!lesson) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
        Lesson not found.{' '}
        <button type="button" onClick={onBackToPaths} className="text-emerald-400 underline cursor-pointer">
          Return to Learning Paths
        </button>
      </div>
    );
  }

  return (
    <LessonReaderBody
      key={lesson.id}
      lesson={lesson}
      onBackToPaths={onBackToPaths}
      onSelectLesson={onSelectLesson}
    />
  );
}

function LessonReaderBody({
  lesson,
  onBackToPaths,
  onSelectLesson,
}: {
  lesson: NonNullable<ReturnType<typeof getLessonById>>;
  onBackToPaths: () => void;
  onSelectLesson: (id: string) => void;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const startLesson = useAcademyStore((s) => s.startLesson);
  const completeLesson = useAcademyStore((s) => s.completeLesson);

  const [selectedOption, setSelectedOption] = useState<string>('');
  const [checkFeedback, setCheckFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    startLesson(lesson.id);
  }, [lesson.id, startLesson]);

  const status = getLessonStatus(
    lesson.id,
    progress.completedLessonIds,
    progress.startedLessonIds,
  );
  const missingPrereqs = getMissingPrerequisitesForLesson(
    lesson.id,
    progress.completedLessonIds,
  );
  const path = getPathById(lesson.pathId);

  const pathLessons = ACADEMY_LESSONS.filter((l) => l.pathId === lesson.pathId);
  const currentIdx = pathLessons.findIndex((l) => l.id === lesson.id);
  const nextLesson = currentIdx >= 0 ? pathLessons[currentIdx + 1] : undefined;

  const handleSubmitCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOption) return;
    const res = completeLesson(lesson.id, selectedOption);
    setCheckFeedback({ correct: res.correct, message: res.feedback });
  };

  if (status === 'locked') {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBackToPaths}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Learning Paths</span>
        </button>

        <div className="rounded-lg border border-amber-500/40 bg-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-300 font-mono text-xs">
            <Lock className="h-4 w-4 shrink-0" />
            <span>PREREQUISITES REQUIRED</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-foreground">{lesson.title}</h2>
          <p className="text-sm text-muted-foreground">
            This lesson is strictly locked until you complete its prerequisite modules:
          </p>
          <ul className="space-y-1.5 text-xs font-mono text-slate-300">
            {missingPrereqs.map((req) => (
              <li key={req}>· {req}</li>
            ))}
          </ul>
          <Button size="sm" variant="secondary" onClick={onBackToPaths}>
            <span>Return to Available Lessons</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPaths}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Learning Paths</span>
        </button>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono text-muted-foreground">
            {path?.code} · {lesson.difficulty} · ~{lesson.estimatedMinutes} min est.
          </span>
          <StatusIndicator status={status} />
        </div>
      </div>

      <article className="rounded-lg border border-border bg-card p-6 space-y-6">
        <header className="space-y-2 border-b border-border pb-4">
          <h2 className="font-display text-2xl font-semibold text-foreground">{lesson.title}</h2>
          <p className="text-xs font-mono text-emerald-400">
            Structured 7-Stage Technical Walkthrough
          </p>
        </header>

        {/* 1. Concept */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            1 · Concept
          </h3>
          <p className="text-sm text-foreground leading-relaxed">{lesson.concept}</p>
        </section>

        {/* 2. Technical Explanation */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            2 · Technical Explanation
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {lesson.technicalExplanation}
          </p>
        </section>

        {/* 3. Visual Demonstration */}
        <section className="space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            3 · Visual Demonstration
          </h3>
          <VisualDiagramPanel
            kind={lesson.visualDiagram.kind}
            caption={lesson.visualDiagram.caption}
            highlights={lesson.visualDiagram.highlights}
          />
        </section>

        {/* 4. Guided Experiment */}
        <section className="rounded-lg border border-border bg-background/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5" />
              <span>4 · Guided Simulator Experiment — {lesson.guidedExperiment.title}</span>
            </h3>
            <Link
              href={lesson.guidedExperiment.linkedRoute}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline"
            >
              <span>{lesson.guidedExperiment.linkedLabLabel}</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
          <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside">
            {lesson.guidedExperiment.instructions.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>

        {/* Key Terminology */}
        <section className="space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Key Terminology</span>
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {lesson.keyTerminology.map((item) => (
              <div key={item.term} className="rounded border border-border bg-background/50 p-3 text-xs">
                <div className="font-mono font-semibold text-foreground">{item.term}</div>
                <div className="text-muted-foreground mt-1">{item.definition}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Knowledge Check */}
        <section className="rounded-lg border border-border bg-background/70 p-4 space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-wider text-emerald-400">
            5 · Knowledge Check (Required for Completion)
          </h3>
          <p className="text-sm font-medium text-foreground">{lesson.knowledgeCheck.prompt}</p>
          <form onSubmit={handleSubmitCheck} className="space-y-2.5">
            {lesson.knowledgeCheck.options.map((opt) => (
              <label
                key={opt.id}
                className="flex items-start gap-2.5 rounded border border-border bg-card px-3 py-2 text-xs cursor-pointer hover:border-slate-700"
              >
                <input
                  type="radio"
                  name={`kc-${lesson.id}`}
                  value={opt.id}
                  checked={selectedOption === opt.id}
                  onChange={() => setSelectedOption(opt.id)}
                  className="mt-0.5 accent-emerald-500"
                />
                <span className="text-slate-200">{opt.label}</span>
              </label>
            ))}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" size="sm" disabled={!selectedOption}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verify Answer &amp; Complete Lesson</span>
              </Button>
              {status === 'completed' && (
                <span className="text-xs font-mono text-emerald-400">
                  Recorded as completed in local progress.
                </span>
              )}
            </div>
          </form>

          {checkFeedback && (
            <div
              className={`rounded border px-3 py-2 text-xs ${
                checkFeedback.correct
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              {checkFeedback.message}
            </div>
          )}
        </section>

        {/* 6. Summary & 7. Next Step */}
        <div className="grid gap-4 sm:grid-cols-2 border-t border-border pt-4 text-xs">
          <div className="space-y-1">
            <div className="font-mono uppercase text-muted-foreground">6 · Summary</div>
            <p className="text-slate-200 leading-relaxed">{lesson.summary}</p>
          </div>
          <div className="space-y-2">
            <div className="font-mono uppercase text-muted-foreground">7 · Next Step</div>
            <p className="text-slate-200 leading-relaxed">{lesson.nextStep}</p>
            {nextLesson && (
              <Button
                size="sm"
                variant="secondary"
                disabled={
                  getLessonStatus(
                    nextLesson.id,
                    progress.completedLessonIds,
                    progress.startedLessonIds,
                  ) === 'locked'
                }
                onClick={() => onSelectLesson(nextLesson.id)}
              >
                <span>Next: {nextLesson.title}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
