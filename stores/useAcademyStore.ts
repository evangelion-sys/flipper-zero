'use client';

import { create } from 'zustand';
import { isLessonUnlocked, getLessonById } from '@/core/academy/curriculumPaths';
import { getMissionById } from '@/core/academy/missions';
import { getScenarioById } from '@/core/academy/scenarios';
import {
  AcademyProgressBundleSchema,
  type AcademyDirection,
  type AcademyProgressBundle,
  type AssessmentAttemptRecord,
  type MissionAttemptRecord,
  type PathId,
} from '@/core/academy/types';
import {
  readPersistedJson,
  removePersistedKey,
  writePersistedJson,
} from '@/core/storage/localPersistence';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import type { AnyLabId } from '@/core/protocol-labs/types';

export const ACADEMY_STORAGE_KEY = 'flipper_lab_academy_v1';
const MAX_ATTEMPTS = 80;
const MAX_RECENT_ARTICLES = 15;

export const DEFAULT_ACADEMY_PROGRESS: AcademyProgressBundle = {
  version: 1,
  preferredLocale: 'en',
  preferredDir: 'ltr',
  startedLessonIds: [],
  completedLessonIds: [],
  completedMissionIds: [],
  missionAttempts: [],
  assessmentAttempts: [],
  completedScenarioIds: [],
  scenarioCompletedSteps: {},
  bookmarkedArticleIds: [],
  recentlyViewedArticleIds: [],
  activeDays: [],
  lastVisitedPathId: null,
  lastVisitedLessonId: null,
};

function persistAcademy(bundle: AcademyProgressBundle): void {
  writePersistedJson(ACADEMY_STORAGE_KEY, AcademyProgressBundleSchema, bundle);
}

function withTodayActiveDay(days: string[]): string[] {
  const today = new Date().toISOString().slice(0, 10);
  if (days.includes(today)) return days;
  return [...days, today];
}

function mapLabBridgeToAnyLabId(lessonId: string): AnyLabId | null {
  const lesson = getLessonById(lessonId);
  if (!lesson) return null;
  if (lesson.guidedExperiment.labBridge?.kind === 'virtual-os') {
    return 'network-os';
  }
  return (lesson.guidedExperiment.labBridge?.labId as AnyLabId | undefined) ?? null;
}

export interface AcademyStoreState {
  hydrated: boolean;
  progress: AcademyProgressBundle;
  hydrateAcademy: () => void;
  setDirection: (dir: AcademyDirection) => void;
  startLesson: (lessonId: string) => { ok: boolean; error?: string };
  completeLesson: (lessonId: string, selectedOptionId: string) => {
    ok: boolean;
    correct: boolean;
    feedback: string;
  };
  recordMissionAttempt: (attempt: Omit<MissionAttemptRecord, 'timestampIso'>) => void;
  recordAssessmentAttempt: (attempt: Omit<AssessmentAttemptRecord, 'timestampIso'>) => void;
  markScenarioStepCompleted: (scenarioId: string, stepId: string) => void;
  resetScenarioProgress: (scenarioId: string) => void;
  toggleBookmarkArticle: (articleId: string) => void;
  recordViewedArticle: (articleId: string) => void;
  setLastVisited: (pathId: PathId | null, lessonId: string | null) => void;
  resetAcademyProgress: () => void;
}

export const useAcademyStore = create<AcademyStoreState>((set, get) => ({
  hydrated: false,
  progress: DEFAULT_ACADEMY_PROGRESS,

  hydrateAcademy: () => {
    const loaded = readPersistedJson(
      ACADEMY_STORAGE_KEY,
      AcademyProgressBundleSchema,
      DEFAULT_ACADEMY_PROGRESS,
    );
    set({ hydrated: true, progress: loaded });
  },

  setDirection: (dir) => {
    const prev = get().progress;
    if (prev.preferredDir === dir) return;
    const next: AcademyProgressBundle = {
      ...prev,
      preferredDir: dir,
    };
    persistAcademy(next);
    set({ progress: next });
  },

  startLesson: (lessonId) => {
    const prev = get().progress;
    if (!isLessonUnlocked(lessonId, prev.completedLessonIds)) {
      return {
        ok: false,
        error: 'Lesson is locked until its prerequisite path, course, or prior lesson is completed.',
      };
    }
    const lesson = getLessonById(lessonId);
    const alreadyStarted = prev.startedLessonIds.includes(lessonId);
    const next: AcademyProgressBundle = {
      ...prev,
      startedLessonIds: alreadyStarted
        ? prev.startedLessonIds
        : [...prev.startedLessonIds, lessonId],
      lastVisitedPathId: lesson?.pathId ?? prev.lastVisitedPathId,
      lastVisitedLessonId: lessonId,
    };
    if (!alreadyStarted || next.lastVisitedLessonId !== prev.lastVisitedLessonId) {
      persistAcademy(next);
      set({ progress: next });
    }
    return { ok: true };
  },

  completeLesson: (lessonId, selectedOptionId) => {
    const prev = get().progress;
    const lesson = getLessonById(lessonId);
    if (!lesson) {
      return { ok: false, correct: false, feedback: 'Lesson not found.' };
    }
    if (!isLessonUnlocked(lessonId, prev.completedLessonIds)) {
      return {
        ok: false,
        correct: false,
        feedback: 'Complete required prerequisites before completing this lesson.',
      };
    }
    const correct = selectedOptionId === lesson.knowledgeCheck.correctOptionId;
    if (!correct) {
      return {
        ok: true,
        correct: false,
        feedback: `Incorrect check answer. Hint: ${lesson.knowledgeCheck.explanation}`,
      };
    }

    const alreadyDone = prev.completedLessonIds.includes(lessonId);
    const next: AcademyProgressBundle = {
      ...prev,
      startedLessonIds: prev.startedLessonIds.includes(lessonId)
        ? prev.startedLessonIds
        : [...prev.startedLessonIds, lessonId],
      completedLessonIds: alreadyDone
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, lessonId],
      activeDays: withTodayActiveDay(prev.activeDays),
      lastVisitedPathId: lesson.pathId,
      lastVisitedLessonId: lessonId,
    };

    persistAcademy(next);
    set({ progress: next });

    const targetLabId = mapLabBridgeToAnyLabId(lessonId);
    if (targetLabId) {
      useProtocolProgressStore.getState().markLessonCompleted(targetLabId, lessonId);
    }

    return {
      ok: true,
      correct: true,
      feedback: `Lesson completed! ${lesson.knowledgeCheck.explanation}`,
    };
  },

  recordMissionAttempt: (attempt) => {
    const prev = get().progress;
    const entry: MissionAttemptRecord = {
      ...attempt,
      timestampIso: new Date().toISOString(),
    };

    const mission = getMissionById(attempt.missionId);
    const nextCompleted =
      attempt.passed && !prev.completedMissionIds.includes(attempt.missionId)
        ? [...prev.completedMissionIds, attempt.missionId]
        : prev.completedMissionIds;

    const next: AcademyProgressBundle = {
      ...prev,
      completedMissionIds: nextCompleted,
      missionAttempts: [entry, ...prev.missionAttempts].slice(0, MAX_ATTEMPTS),
      activeDays: attempt.passed ? withTodayActiveDay(prev.activeDays) : prev.activeDays,
    };
    persistAcademy(next);
    set({ progress: next });

    if (attempt.passed && mission) {
      const store = useProtocolProgressStore.getState();
      const targetLab: AnyLabId =
        mission.labType === 'virtual-os-desktop' || mission.labType === 'virtual-os-network'
          ? 'network-os'
          : ((mission.labType as AnyLabId) ?? 'network-os');
      store.markChallengeCompleted(targetLab, mission.id);
      store.recordExperiment({
        deviceId: mission.deviceId,
        labId: targetLab,
        actionSummary: `Academy Mission Validated: ${mission.title}`,
        configSnapshot: {
          missionId: mission.id,
          domain: mission.domain,
        },
        seed: 0,
      });
    }
  },

  recordAssessmentAttempt: (attempt) => {
    const prev = get().progress;
    const entry: AssessmentAttemptRecord = {
      ...attempt,
      timestampIso: new Date().toISOString(),
    };
    const next: AcademyProgressBundle = {
      ...prev,
      assessmentAttempts: [entry, ...prev.assessmentAttempts].slice(0, MAX_ATTEMPTS),
      activeDays: withTodayActiveDay(prev.activeDays),
    };
    persistAcademy(next);
    set({ progress: next });
  },

  markScenarioStepCompleted: (scenarioId, stepId) => {
    const prev = get().progress;
    const scenario = getScenarioById(scenarioId);
    if (!scenario) return;

    const existingSteps = prev.scenarioCompletedSteps[scenarioId] ?? [];
    const nextSteps = existingSteps.includes(stepId)
      ? existingSteps
      : [...existingSteps, stepId];

    const allDone = scenario.steps.every((s) => nextSteps.includes(s.id));
    const nextCompletedScenarios =
      allDone && !prev.completedScenarioIds.includes(scenarioId)
        ? [...prev.completedScenarioIds, scenarioId]
        : prev.completedScenarioIds;

    const next: AcademyProgressBundle = {
      ...prev,
      scenarioCompletedSteps: {
        ...prev.scenarioCompletedSteps,
        [scenarioId]: nextSteps,
      },
      completedScenarioIds: nextCompletedScenarios,
      activeDays: withTodayActiveDay(prev.activeDays),
    };
    persistAcademy(next);
    set({ progress: next });
  },

  resetScenarioProgress: (scenarioId) => {
    const prev = get().progress;
    const nextStepsMap = { ...prev.scenarioCompletedSteps };
    delete nextStepsMap[scenarioId];
    const next: AcademyProgressBundle = {
      ...prev,
      scenarioCompletedSteps: nextStepsMap,
      completedScenarioIds: prev.completedScenarioIds.filter((id) => id !== scenarioId),
    };
    persistAcademy(next);
    set({ progress: next });
  },

  toggleBookmarkArticle: (articleId) => {
    const prev = get().progress;
    const exists = prev.bookmarkedArticleIds.includes(articleId);
    const next: AcademyProgressBundle = {
      ...prev,
      bookmarkedArticleIds: exists
        ? prev.bookmarkedArticleIds.filter((id) => id !== articleId)
        : [articleId, ...prev.bookmarkedArticleIds],
    };
    persistAcademy(next);
    set({ progress: next });
  },

  recordViewedArticle: (articleId) => {
    const prev = get().progress;
    if (prev.recentlyViewedArticleIds[0] === articleId) return;
    const filtered = prev.recentlyViewedArticleIds.filter((id) => id !== articleId);
    const next: AcademyProgressBundle = {
      ...prev,
      recentlyViewedArticleIds: [articleId, ...filtered].slice(0, MAX_RECENT_ARTICLES),
    };
    persistAcademy(next);
    set({ progress: next });
  },

  setLastVisited: (pathId, lessonId) => {
    const prev = get().progress;
    if (prev.lastVisitedPathId === pathId && prev.lastVisitedLessonId === lessonId) return;
    const next: AcademyProgressBundle = {
      ...prev,
      lastVisitedPathId: pathId,
      lastVisitedLessonId: lessonId,
    };
    persistAcademy(next);
    set({ progress: next });
  },

  resetAcademyProgress: () => {
    removePersistedKey(ACADEMY_STORAGE_KEY);
    set({ progress: DEFAULT_ACADEMY_PROGRESS });
  },
}));
