import { ACADEMY_ASSESSMENTS } from '@/core/academy/assessments';
import {
  ACADEMY_LESSONS,
  getPathCompletionStats,
  LEARNING_PATHS,
} from '@/core/academy/curriculumPaths';
import { ACADEMY_MISSIONS, MISSION_DOMAIN_LABELS } from '@/core/academy/missions';
import { ACADEMY_SCENARIOS } from '@/core/academy/scenarios';
import type {
  AcademyProgressBundle,
  AcademyProgressMetricsSnapshot,
  AchievementDefinition,
  MissionDomain,
  PathId,
} from '@/core/academy/types';

export const ACADEMY_ACHIEVEMENTS: readonly AchievementDefinition[] = [
  {
    id: 'ach-first-experiment',
    title: 'First Experiment',
    description: 'Complete your first Academy lesson or validate your first hands-on mission.',
    category: 'milestone',
    criteriaSummary: '>= 1 completed lesson or >= 1 validated mission',
    evaluate: (s) => s.completedLessonsCount >= 1 || s.completedMissionsCount >= 1,
  },
  {
    id: 'ach-protocol-explorer',
    title: 'Protocol Explorer',
    description: 'Validate at least 2 Wireless & Protocol missions or complete Path C.',
    category: 'domain',
    criteriaSummary: '>= 2 Wireless/Protocol missions or Path C complete',
    evaluate: (s) =>
      s.completedMissionDomains['wireless-protocol'] >= 2 ||
      s.completedPathIds.includes('path-c-protocols'),
  },
  {
    id: 'ach-electronics-apprentice',
    title: 'Electronics Apprentice',
    description: 'Complete at least 2 Electronics missions or finish Path D lessons.',
    category: 'domain',
    criteriaSummary: '>= 2 Electronics missions or Path D complete',
    evaluate: (s) =>
      s.completedMissionDomains.electronics >= 2 ||
      s.completedPathIds.includes('path-d-electronics'),
  },
  {
    id: 'ach-signal-analyst',
    title: 'Signal Analyst',
    description: 'Validate Sub-GHz Waveform, Modulation Comparison, or Logic Trace analysis alongside Path B.',
    category: 'domain',
    criteriaSummary: 'Sub-GHz + Logic Trace/Modulation missions or Path B complete',
    evaluate: (s) =>
      s.completedPathIds.includes('path-b-wireless') ||
      (s.completedMissionIds.includes('mission-subghz-waveform') &&
        (s.completedMissionIds.includes('mission-modulation-compare') ||
          s.completedMissionIds.includes('mission-logic-trace'))),
  },
  {
    id: 'ach-linux-navigator',
    title: 'Linux Navigator',
    description: 'Complete at least 3 Linux Virtual OS missions or finish Path E.',
    category: 'domain',
    criteriaSummary: '>= 3 Linux missions or Path E complete',
    evaluate: (s) =>
      s.completedMissionDomains.linux >= 3 ||
      s.completedPathIds.includes('path-e-linux'),
  },
  {
    id: 'ach-network-investigator',
    title: 'Network Investigator',
    description: 'Complete at least 3 Networking troubleshooting missions or finish Path F.',
    category: 'domain',
    criteriaSummary: '>= 3 Networking missions or Path F complete',
    evaluate: (s) =>
      s.completedMissionDomains.networking >= 3 ||
      s.completedPathIds.includes('path-f-networking-cyber'),
  },
  {
    id: 'ach-mission-specialist',
    title: 'Mission Specialist',
    description: 'Successfully validate 10 or more practical simulator missions across any domains.',
    category: 'mastery',
    criteriaSummary: '>= 10 validated Academy missions',
    evaluate: (s) => s.completedMissionsCount >= 10,
  },
  {
    id: 'ach-systems-thinker',
    title: 'Systems Thinker',
    description: 'Complete at least 2 multi-step Scenarios and pass at least 3 Path Assessments.',
    category: 'mastery',
    criteriaSummary: '>= 2 completed scenarios AND >= 3 passed assessments',
    evaluate: (s) => s.completedScenariosCount >= 2 && s.passedAssessmentsCount >= 3,
  },
];

export function computeRecordedActiveDayStreak(activeDays: ReadonlyArray<string>): number {
  if (activeDays.length === 0) return 0;
  const uniqueSorted = [...new Set(activeDays)].sort();
  let maxStreak = 1;
  let currentStreak = 1;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const prev = Date.parse(`${uniqueSorted[i - 1]}T00:00:00Z`);
    const curr = Date.parse(`${uniqueSorted[i]}T00:00:00Z`);
    if (Number.isNaN(prev) || Number.isNaN(curr)) continue;
    const diffDays = Math.round((curr - prev) / 86_400_000);
    if (diffDays === 1) {
      currentStreak += 1;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else if (diffDays > 1) {
      currentStreak = 1;
    }
  }

  return maxStreak;
}

export function buildProgressMetricsSnapshot(
  bundle: AcademyProgressBundle,
): AcademyProgressMetricsSnapshot {
  const completedPathIds: PathId[] = LEARNING_PATHS.filter((path) => {
    const st = getPathCompletionStats(path.id, bundle.completedLessonIds);
    return st.total > 0 && st.completed >= st.total;
  }).map((p) => p.id);

  const completedMissionDomains: Record<MissionDomain, number> = {
    'wireless-protocol': 0,
    electronics: 0,
    linux: 0,
    networking: 0,
  };

  for (const missionId of bundle.completedMissionIds) {
    const mission = ACADEMY_MISSIONS.find((m) => m.id === missionId);
    if (mission) {
      completedMissionDomains[mission.domain] += 1;
    }
  }

  const passedAssessmentIds = new Set(
    bundle.assessmentAttempts.filter((a) => a.passed).map((a) => a.assessmentId),
  );

  return {
    completedLessonsCount: bundle.completedLessonIds.length,
    completedPathsCount: completedPathIds.length,
    completedMissionsCount: bundle.completedMissionIds.length,
    completedMissionDomains,
    completedMissionIds: [...bundle.completedMissionIds],
    completedPathIds,
    passedAssessmentsCount: passedAssessmentIds.size,
    completedScenariosCount: bundle.completedScenarioIds.length,
    streakDays: computeRecordedActiveDayStreak(bundle.activeDays),
    totalRecordedActions:
      bundle.completedLessonIds.length +
      bundle.missionAttempts.length +
      bundle.assessmentAttempts.length +
      bundle.completedScenarioIds.length,
  };
}

export function evaluateAchievements(bundle: AcademyProgressBundle): Array<{
  achievement: AchievementDefinition;
  unlocked: boolean;
}> {
  const snapshot = buildProgressMetricsSnapshot(bundle);
  return ACADEMY_ACHIEVEMENTS.map((achievement) => ({
    achievement,
    unlocked: achievement.evaluate(snapshot),
  }));
}

export function getOverallAcademySummary(bundle: AcademyProgressBundle): {
  lessonsCompleted: number;
  lessonsTotal: number;
  missionsCompleted: number;
  missionsTotal: number;
  scenariosCompleted: number;
  scenariosTotal: number;
  assessmentsPassed: number;
  assessmentsTotal: number;
  overallCompletionPercent: number;
  streakDays: number;
  domainBreakdown: Array<{
    domain: MissionDomain;
    label: string;
    completed: number;
    total: number;
    percent: number;
  }>;
} {
  const snapshot = buildProgressMetricsSnapshot(bundle);
  const lessonsTotal = ACADEMY_LESSONS.length;
  const missionsTotal = ACADEMY_MISSIONS.length;
  const scenariosTotal = ACADEMY_SCENARIOS.length;
  const assessmentsTotal = ACADEMY_ASSESSMENTS.length;

  const totalUnits = lessonsTotal + missionsTotal + scenariosTotal + assessmentsTotal;
  const completedUnits =
    snapshot.completedLessonsCount +
    snapshot.completedMissionsCount +
    snapshot.completedScenariosCount +
    snapshot.passedAssessmentsCount;

  const domains: MissionDomain[] = [
    'wireless-protocol',
    'electronics',
    'linux',
    'networking',
  ];

  const domainBreakdown = domains.map((domain) => {
    const total = ACADEMY_MISSIONS.filter((m) => m.domain === domain).length;
    const completed = snapshot.completedMissionDomains[domain];
    return {
      domain,
      label: MISSION_DOMAIN_LABELS[domain],
      completed,
      total,
      percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    };
  });

  return {
    lessonsCompleted: snapshot.completedLessonsCount,
    lessonsTotal,
    missionsCompleted: snapshot.completedMissionsCount,
    missionsTotal,
    scenariosCompleted: snapshot.completedScenariosCount,
    scenariosTotal,
    assessmentsPassed: snapshot.passedAssessmentsCount,
    assessmentsTotal,
    overallCompletionPercent:
      totalUnits === 0 ? 0 : Math.round((completedUnits / totalUnits) * 100),
    streakDays: snapshot.streakDays,
    domainBreakdown,
  };
}
