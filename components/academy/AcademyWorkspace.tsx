'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Compass,
  GitBranch,
  Play,
  ShieldCheck,
  Target,
} from 'lucide-react';
import {
  ACADEMY_LESSONS,
  getLessonById,
  getPathCompletionStats,
  getPathStatus,
  isLessonUnlocked,
  LEARNING_PATHS,
} from '@/core/academy/curriculumPaths';
import { ACADEMY_MISSIONS, MISSION_DOMAIN_LABELS } from '@/core/academy/missions';
import { ACADEMY_SCENARIOS } from '@/core/academy/scenarios';
import { KNOWLEDGE_ARTICLES } from '@/core/academy/knowledgeLibrary';
import {
  evaluateAchievements,
  getOverallAcademySummary,
} from '@/core/academy/progression';
import { ACADEMY_DEFAULT_LOCALE } from '@/core/academy/i18n';
import type { PathId } from '@/core/academy/types';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { LearningPathsView } from '@/components/academy/LearningPathsView';
import { MissionWorkspaceView } from '@/components/academy/MissionWorkspaceView';
import { ScenarioWorkspaceView } from '@/components/academy/ScenarioWorkspaceView';
import { AssessmentRunnerView } from '@/components/academy/AssessmentRunnerView';
import { KnowledgeLibraryView } from '@/components/academy/KnowledgeLibraryView';
import { ProgressAchievementsView } from '@/components/academy/ProgressAchievementsView';
import { StatusIndicator } from '@/components/academy/StatusBadgeText';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type AcademyTabId =
  | 'overview'
  | 'paths'
  | 'missions'
  | 'scenarios'
  | 'assessments'
  | 'library'
  | 'progress';

export function AcademyWorkspace({
  initialTab = 'overview',
}: {
  initialTab?: AcademyTabId;
}) {
  const hydrated = useAcademyStore((s) => s.hydrated);
  const progress = useAcademyStore((s) => s.progress);
  const hydrateAcademy = useAcademyStore((s) => s.hydrateAcademy);

  const [activeTab, setActiveTab] = useState<AcademyTabId>(initialTab);
  const [selectedPathId, setSelectedPathId] = useState<PathId | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) {
      hydrateAcademy();
    }
  }, [hydrated, hydrateAcademy]);

  const summary = getOverallAcademySummary(progress);
  const achievements = evaluateAchievements(progress);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const isBrandNewLearner =
    progress.completedLessonIds.length === 0 &&
    progress.startedLessonIds.length === 0 &&
    progress.completedMissionIds.length === 0 &&
    progress.missionAttempts.length === 0 &&
    progress.assessmentAttempts.length === 0 &&
    progress.completedScenarioIds.length === 0;

  const continueLesson =
    (progress.lastVisitedLessonId ? getLessonById(progress.lastVisitedLessonId) : undefined) ??
    ACADEMY_LESSONS.find(
      (l) =>
        !progress.completedLessonIds.includes(l.id) &&
        isLessonUnlocked(l.id, progress.completedLessonIds),
    ) ??
    ACADEMY_LESSONS[0];

  const recentCompletedLessons = progress.completedLessonIds
    .slice(-4)
    .reverse()
    .map((id) => getLessonById(id))
    .filter((l): l is NonNullable<typeof l> => Boolean(l));

  const recommendedMission =
    ACADEMY_MISSIONS.find((m) => !progress.completedMissionIds.includes(m.id)) ??
    ACADEMY_MISSIONS[0];

  const openLessonInPaths = (pathId: PathId, lessonId: string) => {
    setSelectedPathId(pathId);
    setSelectedLessonId(lessonId);
    setActiveTab('paths');
  };

  const openAssessmentForPath = (pathId: PathId) => {
    const map: Record<PathId, string> = {
      'path-a-foundations': 'assess-path-a',
      'path-b-wireless': 'assess-path-b',
      'path-c-protocols': 'assess-path-c',
      'path-d-electronics': 'assess-path-d',
      'path-e-linux': 'assess-path-e',
      'path-f-networking-cyber': 'assess-path-f',
    };
    setSelectedAssessmentId(map[pathId]);
    setActiveTab('assessments');
  };

  const tabs: Array<{
    id: AcademyTabId;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.overview, Icon: Compass },
    { id: 'paths', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.paths, Icon: BookOpen },
    { id: 'missions', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.missions, Icon: Target },
    { id: 'scenarios', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.scenarios, Icon: GitBranch },
    { id: 'assessments', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.assessments, Icon: ClipboardCheck },
    { id: 'library', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.library, Icon: BookMarked },
    { id: 'progress', label: ACADEMY_DEFAULT_LOCALE.labels.tabs.progress, Icon: Award },
  ];

  return (
    <div dir={progress.preferredDir} className="space-y-6">
      {/* Academy Masthead */}
      <section className="lab-grid-surface rounded-lg border border-border bg-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-400">
              <span>PHASE 8 · ENGINEERING ACADEMY</span>
              <span aria-hidden="true">·</span>
              <span>SIMULATOR-INTEGRATED CURRICULUM</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground">
              {ACADEMY_DEFAULT_LOCALE.labels.academyTitle}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {ACADEMY_DEFAULT_LOCALE.labels.academySubtitle}
            </p>
          </div>

          <div className="rounded border border-border bg-background/80 px-3.5 py-2.5 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Isolated Educational Sandbox</span>
            </div>
            <div className="text-[11px] text-muted-foreground max-w-xs">
              {ACADEMY_DEFAULT_LOCALE.labels.safetyNotice}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Academy sections" className="flex flex-wrap gap-1.5 border-t border-border pt-4">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id !== 'paths') {
                    setSelectedLessonId(null);
                  }
                  if (id !== 'missions') {
                    setSelectedMissionId(null);
                  }
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* Active Workspace Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Honest Empty State vs Continue Learning Banner */}
          {isBrandNewLearner ? (
            <div className="rounded-lg border border-border bg-card p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {ACADEMY_DEFAULT_LOCALE.labels.emptyStateTitle}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {ACADEMY_DEFAULT_LOCALE.labels.emptyStateDescription}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() => openLessonInPaths('path-a-foundations', 'lesson-a1-mcu')}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Path A Lesson 1</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSelectedMissionId(recommendedMission.id);
                    setActiveTab('missions');
                  }}
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Try First Mission</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-lg border border-emerald-500/40 bg-card p-5 space-y-3">
                <div className="text-xs font-mono text-emerald-400">Continue Learning</div>
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {continueLesson.title}
                </h2>
                <p className="text-xs text-muted-foreground">{continueLesson.concept}</p>
                <Button
                  size="sm"
                  onClick={() => openLessonInPaths(continueLesson.pathId, continueLesson.id)}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume Lesson</span>
                </Button>
              </div>

              <div className="rounded-lg border border-border bg-card p-5 space-y-2 text-xs">
                <div className="font-mono text-muted-foreground">Real Local Snapshot</div>
                <div className="text-2xl font-mono font-semibold text-foreground tabular-nums">
                  {summary.overallCompletionPercent}% Overall
                </div>
                <div className="text-muted-foreground tabular-nums">
                  {summary.lessonsCompleted}/{summary.lessonsTotal} lessons ·{' '}
                  {summary.missionsCompleted}/{summary.missionsTotal} missions ·{' '}
                  {unlockedCount}/{achievements.length} achievements
                </div>
                <div className="text-emerald-400 font-mono tabular-nums">
                  Streak: {summary.streakDays} {summary.streakDays === 1 ? 'day' : 'days'}
                </div>
              </div>
            </div>
          )}

          {/* Learning Paths A-F Overview */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Structured Learning Paths (A–F)
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('paths')}
                className="text-xs text-emerald-400 hover:underline cursor-pointer"
              >
                Explore all courses &amp; lessons
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {LEARNING_PATHS.map((path) => {
                const status = getPathStatus(
                  path.id,
                  progress.completedLessonIds,
                  progress.startedLessonIds,
                );
                const stats = getPathCompletionStats(path.id, progress.completedLessonIds);
                return (
                  <div
                    key={path.id}
                    className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-emerald-400">
                          {path.code} · {path.difficulty}
                        </span>
                        <StatusIndicator status={status} />
                      </div>
                      <h3 className="font-display text-base font-semibold text-foreground">
                        {path.title}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {path.subtitle}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {stats.completed}/{stats.total} lessons · ~{path.estimatedMinutes}m est.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPathId(path.id);
                          setSelectedLessonId(null);
                          setActiveTab('paths');
                        }}
                        className="font-medium text-emerald-400 hover:underline cursor-pointer"
                      >
                        Open Path
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Missions + Scenarios + Knowledge Shortcuts */}
          <section className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-lg border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-foreground">
                  Next Recommended Mission
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('missions')}
                  className="text-xs text-emerald-400 hover:underline cursor-pointer"
                >
                  All {ACADEMY_MISSIONS.length} Missions
                </button>
              </div>
              <div className="text-xs font-mono text-sky-300">
                {MISSION_DOMAIN_LABELS[recommendedMission.domain]} · {recommendedMission.difficulty}
              </div>
              <div className="font-medium text-sm text-foreground">
                {recommendedMission.title}
              </div>
              <p className="text-xs text-muted-foreground">{recommendedMission.summary}</p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSelectedMissionId(recommendedMission.id);
                  setActiveTab('missions');
                }}
              >
                <Target className="h-3.5 w-3.5" />
                <span>Launch Mission</span>
              </Button>
            </div>

            <div className="rounded-lg border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-foreground">
                  Diagnostic Scenarios ({ACADEMY_SCENARIOS.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('scenarios')}
                  className="text-xs text-emerald-400 hover:underline cursor-pointer"
                >
                  Open Scenarios
                </button>
              </div>
              <ul className="space-y-2 text-xs text-muted-foreground">
                {ACADEMY_SCENARIOS.map((sc) => (
                  <li key={sc.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-slate-200">{sc.title}</span>
                    <span className="font-mono shrink-0">
                      {progress.completedScenarioIds.includes(sc.id) ? 'Done' : `${sc.steps.length} steps`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-foreground">
                  Technical Reference &amp; Recent Lessons
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="text-xs text-emerald-400 hover:underline cursor-pointer"
                >
                  Library ({KNOWLEDGE_ARTICLES.length})
                </button>
              </div>
              {recentCompletedLessons.length > 0 ? (
                <ul className="space-y-1.5 text-xs">
                  {recentCompletedLessons.map((l) => (
                    <li key={l.id} className="text-emerald-300 truncate">
                      · Completed: {l.title}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No completed lessons recorded yet. Reference guides cover 12 hardware, RF, protocol, Linux, and security categories.
                </p>
              )}
              <Button size="sm" variant="outline" onClick={() => setActiveTab('library')}>
                <BookMarked className="h-3.5 w-3.5" />
                <span>Browse Knowledge Library</span>
              </Button>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'paths' && (
        <LearningPathsView
          initialPathId={selectedPathId}
          initialLessonId={selectedLessonId}
          onOpenAssessmentForPath={openAssessmentForPath}
        />
      )}

      {activeTab === 'missions' && (
        <MissionWorkspaceView initialMissionId={selectedMissionId} />
      )}

      {activeTab === 'scenarios' && <ScenarioWorkspaceView />}

      {activeTab === 'assessments' && (
        <AssessmentRunnerView initialAssessmentId={selectedAssessmentId} />
      )}

      {activeTab === 'library' && <KnowledgeLibraryView />}

      {activeTab === 'progress' && <ProgressAchievementsView />}
    </div>
  );
}
