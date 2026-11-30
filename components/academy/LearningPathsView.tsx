'use client';

import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Lock } from 'lucide-react';
import {
  getCourseStatus,
  getCoursesForPath,
  getLessonStatus,
  getLessonsForCourse,
  getPathById,
  getPathCompletionStats,
  getPathStatus,
  LEARNING_PATHS,
} from '@/core/academy/curriculumPaths';
import type { DifficultyLevel, LearningItemStatus, PathId } from '@/core/academy/types';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { StatusIndicator } from '@/components/academy/StatusBadgeText';
import { LessonReaderView } from '@/components/academy/LessonReaderView';
import { cn } from '@/lib/utils';

export function LearningPathsView({
  initialPathId,
  initialLessonId,
  onOpenAssessmentForPath,
}: {
  initialPathId?: PathId | null;
  initialLessonId?: string | null;
  onOpenAssessmentForPath?: (pathId: PathId) => void;
}) {
  const progress = useAcademyStore((s) => s.progress);
  const [selectedPathId, setSelectedPathId] = useState<PathId>(
    initialPathId ?? 'path-a-foundations',
  );
  const [activeLessonId, setActiveLessonId] = useState<string | null>(initialLessonId ?? null);
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<LearningItemStatus | 'all'>('all');

  if (activeLessonId) {
    return (
      <LessonReaderView
        lessonId={activeLessonId}
        onBackToPaths={() => setActiveLessonId(null)}
        onSelectLesson={(id) => setActiveLessonId(id)}
      />
    );
  }

  const filteredPaths = LEARNING_PATHS.filter((path) => {
    if (difficultyFilter !== 'all' && path.difficulty !== difficultyFilter) return false;
    const pStatus = getPathStatus(
      path.id,
      progress.completedLessonIds,
      progress.startedLessonIds,
    );
    if (statusFilter !== 'all' && pStatus !== statusFilter) return false;
    return true;
  });

  const activePath =
    filteredPaths.find((p) => p.id === selectedPathId) ??
    getPathById(selectedPathId) ??
    LEARNING_PATHS[0];
  const activePathStats = getPathCompletionStats(activePath.id, progress.completedLessonIds);
  const activePathStatus = getPathStatus(
    activePath.id,
    progress.completedLessonIds,
    progress.startedLessonIds,
  );
  const courses = getCoursesForPath(activePath.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">
            Structured Learning Paths (A–F)
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Sequential hardware, wireless, protocol, electronics, Linux, and networking courses with strict prerequisite enforcement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter Paths by Difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'all')}
            className="rounded border border-border bg-card px-2.5 py-1.5 text-foreground"
          >
            <option value="all">All Difficulties</option>
            <option value="foundation">Foundation</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <select
            aria-label="Filter Paths by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as LearningItemStatus | 'all')}
            className="rounded border border-border bg-card px-2.5 py-1.5 text-foreground"
          >
            <option value="all">All Statuses</option>
            <option value="not-started">Not Started</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="locked">Locked</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Path Selector Column */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredPaths.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-4 text-xs text-muted-foreground">
              No learning paths match current filters.
            </div>
          ) : (
            filteredPaths.map((path) => {
              const pStatus = getPathStatus(
                path.id,
                progress.completedLessonIds,
                progress.startedLessonIds,
              );
              const stats = getPathCompletionStats(path.id, progress.completedLessonIds);
              const isSelected = path.id === activePath.id;
              return (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => setSelectedPathId(path.id)}
                  className={cn(
                    'w-full text-left rounded-lg border p-4 space-y-2 cursor-pointer transition-colors',
                    isSelected
                      ? 'border-emerald-500/60 bg-emerald-500/5'
                      : 'border-border bg-card hover:border-slate-700',
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-emerald-400">
                      {path.code} · {path.difficulty}
                    </span>
                    <StatusIndicator status={pStatus} />
                  </div>
                  <div className="font-display text-sm font-semibold text-foreground">
                    {path.title}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground tabular-nums">
                    <span>
                      {stats.completed}/{stats.total} lessons ({stats.percent}%)
                    </span>
                    <span>~{path.estimatedMinutes} min est.</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active Path Detail + Courses & Lessons */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-mono text-emerald-400">
                  {activePath.code} · {activePath.difficulty} · ~{activePath.estimatedMinutes} min est.
                </div>
                <h3 className="font-display text-xl font-semibold text-foreground">
                  {activePath.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {activePath.subtitle}
                </p>
              </div>
              <StatusIndicator status={activePathStatus} />
            </div>

            {activePathStatus === 'locked' && (
              <div className="rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  Path locked. Complete prerequisite path(s):{' '}
                  {activePath.prerequisites
                    .map((pid) => getPathById(pid)?.title ?? pid)
                    .join(', ')}
                </span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 border-t border-border pt-3 text-xs">
              <div>
                <div className="font-mono text-muted-foreground uppercase text-[11px]">
                  Objectives
                </div>
                <ul className="mt-1 space-y-1 text-slate-300">
                  {activePath.objectives.map((obj) => (
                    <li key={obj}>· {obj}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <div className="font-mono text-muted-foreground uppercase text-[11px]">
                  Completion Progress
                </div>
                <div className="font-mono text-foreground tabular-nums">
                  {activePathStats.completed}/{activePathStats.total} lessons completed (
                  {activePathStats.percent}%)
                </div>
                <p className="text-muted-foreground">{activePath.completionCriteria}</p>
                {onOpenAssessmentForPath && (
                  <button
                    type="button"
                    onClick={() => onOpenAssessmentForPath(activePath.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                  >
                    <span>Open {activePath.code} Assessment</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Courses */}
          <div className="space-y-4">
            {courses.map((course) => {
              const cStatus = getCourseStatus(
                course.id,
                progress.completedLessonIds,
                progress.startedLessonIds,
              );
              const lessons = getLessonsForCourse(course.id);
              return (
                <div
                  key={course.id}
                  className="rounded-lg border border-border bg-card p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-semibold text-foreground">
                        {course.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5">{course.summary}</p>
                    </div>
                    <StatusIndicator status={cStatus} />
                  </div>

                  <div className="divide-y divide-border rounded-md border border-border bg-background/50">
                    {lessons.map((lesson) => {
                      const lStatus = getLessonStatus(
                        lesson.id,
                        progress.completedLessonIds,
                        progress.startedLessonIds,
                      );
                      const isLocked = lStatus === 'locked';
                      return (
                        <div
                          key={lesson.id}
                          className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-xs">
                              {isLocked ? (
                                <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              ) : lStatus === 'completed' ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <BookOpen className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                              )}
                              <span className="font-medium text-foreground truncate">
                                {lesson.title}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-muted-foreground">
                              {lesson.difficulty} · ~{lesson.estimatedMinutes} min est. ·{' '}
                              {lesson.guidedExperiment.linkedLabLabel}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <StatusIndicator status={lStatus} />
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => setActiveLessonId(lesson.id)}
                              className={cn(
                                'rounded border px-2.5 py-1 text-xs font-medium transition-colors',
                                isLocked
                                  ? 'border-border text-slate-500 cursor-not-allowed'
                                  : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer',
                              )}
                            >
                              {lStatus === 'completed'
                                ? 'Review'
                                : isLocked
                                  ? 'Locked'
                                  : 'Open Lesson'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
