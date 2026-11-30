'use client';

import { create } from 'zustand';
import { LAB_CHALLENGES, LAB_FUNDAMENTALS } from '@/core/protocol-labs/curriculum';
import { PROTOCOL_LABS_METADATA } from '@/core/protocol-labs/metadata';
import {
  ELECTRONICS_CHALLENGES,
  ELECTRONICS_FUNDAMENTALS,
} from '@/core/electronics/curriculum';
import { ELECTRONICS_LABS_METADATA } from '@/core/electronics/metadata';
import {
  VIRTUAL_OS_CHALLENGES,
  VIRTUAL_OS_LESSONS,
} from '@/core/virtual-os/curriculum/VirtualOSCurriculum';
import {
  AnyLabId,
  ChallengeDifficulty,
  ElectronicsLabId,
  ExperimentHistoryEntry,
  ProtocolLabId,
  ProtocolProgressBundle,
  ProtocolProgressBundleSchema,
} from '@/core/protocol-labs/types';
import {
  readPersistedJson,
  removePersistedKey,
  writePersistedJson,
} from '@/core/storage/localPersistence';

export const PROTOCOL_PROGRESS_STORAGE_KEY = 'flipper_lab_protocol_progress_v1';
const MAX_HISTORY_ENTRIES = 100;

const DEFAULT_PROGRESS: ProtocolProgressBundle = {
  version: 1,
  selectedDifficulty: 'all',
  completedLessons: {},
  completedChallenges: {},
  unlockedMilestones: [],
  history: [],
};

function persist(bundle: ProtocolProgressBundle): void {
  writePersistedJson(PROTOCOL_PROGRESS_STORAGE_KEY, ProtocolProgressBundleSchema, bundle);
}

function computeMilestones(bundle: ProtocolProgressBundle): string[] {
  const milestones: string[] = [];
  const totalCompletedChallenges = Object.values(bundle.completedChallenges).reduce(
    (sum, arr) => sum + arr.length,
    0,
  );
  const totalCompletedLessons = Object.values(bundle.completedLessons).reduce(
    (sum, arr) => sum + arr.length,
    0,
  );

  if (totalCompletedLessons >= 1) milestones.push('first-fundamentals-complete');
  if (totalCompletedChallenges >= 1) milestones.push('first-challenge-validated');

  const protocolCompletedChallenges = PROTOCOL_LABS_METADATA.reduce(
    (sum, lab) => sum + (bundle.completedChallenges[lab.id]?.length ?? 0),
    0,
  );
  if (protocolCompletedChallenges >= 6) milestones.push('protocol-explorer-6');
  if (protocolCompletedChallenges >= LAB_CHALLENGES.length) {
    milestones.push('all-protocol-challenges-mastered');
  }

  for (const lab of PROTOCOL_LABS_METADATA) {
    const labChallenges = LAB_CHALLENGES.filter((c) => c.labId === lab.id);
    const done = bundle.completedChallenges[lab.id] ?? [];
    if (labChallenges.length > 0 && done.length >= labChallenges.length) {
      milestones.push(`${lab.id}-mastery`);
    }
  }

  const electronicsCompletedChallenges = ELECTRONICS_LABS_METADATA.reduce(
    (sum, lab) => sum + (bundle.completedChallenges[lab.id]?.length ?? 0),
    0,
  );
  if (electronicsCompletedChallenges >= 7) milestones.push('electronics-explorer-7');
  if (electronicsCompletedChallenges >= ELECTRONICS_CHALLENGES.length) {
    milestones.push('all-electronics-challenges-mastered');
  }

  for (const lab of ELECTRONICS_LABS_METADATA) {
    const labChallenges = ELECTRONICS_CHALLENGES.filter((c) => c.labId === lab.id);
    const done = bundle.completedChallenges[lab.id] ?? [];
    if (labChallenges.length > 0 && done.length >= labChallenges.length) {
      milestones.push(`electronics-${lab.id}-mastery`);
    }
  }

  const networkOsDone = bundle.completedChallenges['network-os']?.length ?? 0;
  if (networkOsDone >= 3) milestones.push('network-os-explorer');
  if (networkOsDone >= VIRTUAL_OS_CHALLENGES.length) {
    milestones.push('network-os-mastery');
  }

  return milestones;
}

export interface ProtocolProgressStoreState {
  hydrated: boolean;
  progress: ProtocolProgressBundle;
  hydrateProgress: () => void;
  setDifficultyFilter: (difficulty: ChallengeDifficulty | 'all') => void;
  markLessonCompleted: (labId: AnyLabId, lessonId: string) => void;
  markChallengeCompleted: (labId: AnyLabId, challengeId: string) => void;
  recordExperiment: (entry: Omit<ExperimentHistoryEntry, 'id' | 'timestampIso' | 'synthetic'>) => void;
  clearLabHistory: (labId?: AnyLabId) => void;
  resetAllProgress: () => void;
  getLabCompletionPercent: (labId: ProtocolLabId) => number;
  getOverallCompletionPercent: () => number;
  getElectronicsLabCompletionPercent: (labId: ElectronicsLabId) => number;
  getElectronicsOverallCompletionPercent: () => number;
  getNetworkOSCompletionPercent: () => number;
}

let historySeq = 0;

export const useProtocolProgressStore = create<ProtocolProgressStoreState>((set, get) => ({
  hydrated: false,
  progress: DEFAULT_PROGRESS,

  hydrateProgress: () => {
    const loaded = readPersistedJson(
      PROTOCOL_PROGRESS_STORAGE_KEY,
      ProtocolProgressBundleSchema,
      DEFAULT_PROGRESS,
    );
    set({ hydrated: true, progress: loaded });
  },

  setDifficultyFilter: (difficulty) => {
    const next: ProtocolProgressBundle = {
      ...get().progress,
      selectedDifficulty: difficulty,
    };
    persist(next);
    set({ progress: next });
  },

  markLessonCompleted: (labId, lessonId) => {
    const prev = get().progress;
    const currentList = prev.completedLessons[labId] ?? [];
    if (currentList.includes(lessonId)) return;

    const nextBase: ProtocolProgressBundle = {
      ...prev,
      completedLessons: {
        ...prev.completedLessons,
        [labId]: [...currentList, lessonId],
      },
    };
    const next: ProtocolProgressBundle = {
      ...nextBase,
      unlockedMilestones: computeMilestones(nextBase),
    };
    persist(next);
    set({ progress: next });
  },

  markChallengeCompleted: (labId, challengeId) => {
    const prev = get().progress;
    const currentList = prev.completedChallenges[labId] ?? [];
    if (currentList.includes(challengeId)) return;

    const nextBase: ProtocolProgressBundle = {
      ...prev,
      completedChallenges: {
        ...prev.completedChallenges,
        [labId]: [...currentList, challengeId],
      },
    };
    const next: ProtocolProgressBundle = {
      ...nextBase,
      unlockedMilestones: computeMilestones(nextBase),
    };
    persist(next);
    set({ progress: next });
  },

  recordExperiment: (entry) => {
    historySeq += 1;
    const prev = get().progress;
    const newItem: ExperimentHistoryEntry = {
      ...entry,
      id: `exp-${Date.now().toString(36)}-${historySeq}`,
      timestampIso: new Date().toISOString(),
      synthetic: true,
    };
    const next: ProtocolProgressBundle = {
      ...prev,
      history: [newItem, ...prev.history].slice(0, MAX_HISTORY_ENTRIES),
    };
    persist(next);
    set({ progress: next });
  },

  clearLabHistory: (labId) => {
    const prev = get().progress;
    const next: ProtocolProgressBundle = {
      ...prev,
      history: labId ? prev.history.filter((item) => item.labId !== labId) : [],
    };
    persist(next);
    set({ progress: next });
  },

  resetAllProgress: () => {
    removePersistedKey(PROTOCOL_PROGRESS_STORAGE_KEY);
    set({ progress: DEFAULT_PROGRESS });
  },

  getLabCompletionPercent: (labId) => {
    const { progress } = get();
    const totalLessons = LAB_FUNDAMENTALS[labId]?.length ?? 0;
    const totalChallenges = LAB_CHALLENGES.filter((c) => c.labId === labId).length;
    const totalItems = totalLessons + totalChallenges;
    if (totalItems === 0) return 0;
    const doneLessons = (progress.completedLessons[labId] ?? []).length;
    const doneChallenges = (progress.completedChallenges[labId] ?? []).length;
    return Math.round(((doneLessons + doneChallenges) / totalItems) * 100);
  },

  getOverallCompletionPercent: () => {
    const { progress } = get();
    const totalLessons = Object.values(LAB_FUNDAMENTALS).reduce((sum, list) => sum + list.length, 0);
    const totalChallenges = LAB_CHALLENGES.length;
    const totalItems = totalLessons + totalChallenges;
    if (totalItems === 0) return 0;
    const doneLessons = PROTOCOL_LABS_METADATA.reduce(
      (sum, lab) => sum + (progress.completedLessons[lab.id]?.length ?? 0),
      0,
    );
    const doneChallenges = PROTOCOL_LABS_METADATA.reduce(
      (sum, lab) => sum + (progress.completedChallenges[lab.id]?.length ?? 0),
      0,
    );
    return Math.round(((doneLessons + doneChallenges) / totalItems) * 100);
  },

  getElectronicsLabCompletionPercent: (labId) => {
    const { progress } = get();
    const totalLessons = ELECTRONICS_FUNDAMENTALS[labId]?.length ?? 0;
    const totalChallenges = ELECTRONICS_CHALLENGES.filter((c) => c.labId === labId).length;
    const totalItems = totalLessons + totalChallenges;
    if (totalItems === 0) return 0;
    const doneLessons = (progress.completedLessons[labId] ?? []).length;
    const doneChallenges = (progress.completedChallenges[labId] ?? []).length;
    return Math.round(((doneLessons + doneChallenges) / totalItems) * 100);
  },

  getElectronicsOverallCompletionPercent: () => {
    const { progress } = get();
    const totalLessons = Object.values(ELECTRONICS_FUNDAMENTALS).reduce(
      (sum, list) => sum + list.length,
      0,
    );
    const totalChallenges = ELECTRONICS_CHALLENGES.length;
    const totalItems = totalLessons + totalChallenges;
    if (totalItems === 0) return 0;
    const doneLessons = ELECTRONICS_LABS_METADATA.reduce(
      (sum, lab) => sum + (progress.completedLessons[lab.id]?.length ?? 0),
      0,
    );
    const doneChallenges = ELECTRONICS_LABS_METADATA.reduce(
      (sum, lab) => sum + (progress.completedChallenges[lab.id]?.length ?? 0),
      0,
    );
    return Math.round(((doneLessons + doneChallenges) / totalItems) * 100);
  },

  getNetworkOSCompletionPercent: () => {
    const { progress } = get();
    const total = VIRTUAL_OS_LESSONS.length + VIRTUAL_OS_CHALLENGES.length;
    if (total === 0) return 0;
    const doneLessons = (progress.completedLessons['network-os'] ?? []).length;
    const doneChallenges = (progress.completedChallenges['network-os'] ?? []).length;
    return Math.round(((doneLessons + doneChallenges) / total) * 100);
  },
}));
