import { z } from 'zod';
import type { DeviceId } from '@/types/device';
import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';

export const PathIdSchema = z.enum([
  'path-a-foundations',
  'path-b-wireless',
  'path-c-protocols',
  'path-d-electronics',
  'path-e-linux',
  'path-f-networking-cyber',
]);
export type PathId = z.infer<typeof PathIdSchema>;

export type DifficultyLevel = 'foundation' | 'intermediate' | 'advanced';

export type LearningItemStatus =
  | 'locked'
  | 'available'
  | 'not-started'
  | 'in-progress'
  | 'completed';

export type VisualDiagramKind =
  | 'mcu-bus-architecture'
  | 'subghz-ask-fsk'
  | 'nfc-ndef-frames'
  | 'spi-cpol-cpha'
  | 'linux-process-tree'
  | 'tcpip-subnet-routing';

export type KnowledgeCategory =
  | 'Hardware'
  | 'Electronics'
  | 'Embedded Systems'
  | 'Radio Frequency'
  | 'NFC and RFID'
  | 'Infrared'
  | 'Bluetooth'
  | 'USB'
  | 'Linux'
  | 'Networking'
  | 'Protocol Analysis'
  | 'Cybersecurity Fundamentals';

export interface LearningPath {
  id: PathId;
  code: string;
  title: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  prerequisites: PathId[];
  recommendedDevices: DeviceId[];
  objectives: string[];
  completionCriteria: string;
  courseIds: string[];
  simulatorModules: string[];
}

export interface Course {
  id: string;
  pathId: PathId;
  order: number;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  prerequisites: string[];
  lessonIds: string[];
  objectives: string[];
}

export interface AcademyLesson {
  id: string;
  courseId: string;
  pathId: PathId;
  title: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  prerequisites: string[];
  concept: string;
  technicalExplanation: string;
  visualDiagram: {
    kind: VisualDiagramKind;
    caption: string;
    highlights: string[];
  };
  guidedExperiment: {
    title: string;
    instructions: string[];
    linkedRoute: string;
    linkedLabLabel: string;
    labBridge?: {
      kind: 'protocol' | 'electronics' | 'virtual-os';
      labId?: string;
    };
  };
  knowledgeCheck: {
    prompt: string;
    options: Array<{ id: string; label: string }>;
    correctOptionId: string;
    explanation: string;
  };
  summary: string;
  nextStep: string;
  keyTerminology: Array<{ term: string; definition: string }>;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  category: KnowledgeCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  summary: string;
  sections: Array<{ heading: string; body: string }>;
  glossary: Array<{ term: string; definition: string }>;
  relatedLessonIds: string[];
  relatedLabRoutes: Array<{ label: string; href: string }>;
  references: Array<{ title: string; url: string }>;
}

export type MissionDomain =
  | 'wireless-protocol'
  | 'electronics'
  | 'linux'
  | 'networking';

export interface MissionRuntimeContext {
  session: SimulationSession | null;
  kernel: VirtualOSKernel;
}

export interface MissionTaskItem {
  id: string;
  title: string;
  detail: string;
  check: (ctx: MissionRuntimeContext) => boolean;
}

export interface MissionValidationResult {
  passed: boolean;
  scorePercent: number;
  passedTaskIds: string[];
  totalTasks: number;
  feedback: string;
}

export interface MissionDefinition {
  id: string;
  domain: MissionDomain;
  title: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  summary: string;
  briefing: string;
  targetKind: 'simulation-module' | 'virtual-os';
  moduleId?: string;
  deviceId: DeviceId;
  labType: string;
  learningObjectives: string[];
  prerequisites: string[];
  hints: string[];
  rubric: Array<{ criterion: string; weightPercent: number }>;
  solutionExplanation: string;
  initializeWorkspace: (ctx: MissionRuntimeContext) => void | Promise<void>;
  tasks: MissionTaskItem[];
  validate: (ctx: MissionRuntimeContext) => MissionValidationResult;
}

export interface ScenarioStep {
  id: string;
  title: string;
  description: string;
  targetKind: 'simulation-module' | 'virtual-os';
  moduleId?: string;
  deviceId: DeviceId;
  labType: string;
  hint: string;
  prepareStep: (ctx: MissionRuntimeContext) => void | Promise<void>;
  validateStep: (ctx: MissionRuntimeContext) => {
    passed: boolean;
    feedback: string;
  };
}

export interface ScenarioDefinition {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  summary: string;
  safetyBoundary: string;
  steps: ScenarioStep[];
}

export type AssessmentQuestion =
  | {
      id: string;
      type: 'multiple-choice' | 'scenario';
      prompt: string;
      points: number;
      options: Array<{ id: string; label: string }>;
      correctOptionId: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'multiple-select';
      prompt: string;
      points: number;
      options: Array<{ id: string; label: string }>;
      correctOptionIds: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'true-false';
      prompt: string;
      points: number;
      correctValue: boolean;
      explanation: string;
    }
  | {
      id: string;
      type: 'matching';
      prompt: string;
      points: number;
      pairs: Array<{ id: string; left: string; right: string }>;
      explanation: string;
    }
  | {
      id: string;
      type: 'ordering';
      prompt: string;
      points: number;
      steps: Array<{ id: string; label: string }>;
      correctOrderIds: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'short-answer';
      prompt: string;
      points: number;
      expectedKeywordsAnyOf: string[];
      expectedKeywordsAllOf?: string[];
      sampleExpectedAnswer: string;
      gradingMethodLabel: string;
      explanation: string;
    };

export interface AssessmentDefinition {
  id: string;
  pathId: PathId;
  title: string;
  description: string;
  estimatedMinutes: number;
  passingScorePercent: number;
  questions: AssessmentQuestion[];
}

export type AssessmentResponseValue =
  | string
  | boolean
  | string[]
  | Record<string, string>;

export type AssessmentResponseMap = Record<string, AssessmentResponseValue>;

export interface QuestionEvaluationDetail {
  questionId: string;
  correct: boolean;
  earnedPoints: number;
  maxPoints: number;
  explanation: string;
}

export interface AssessmentEvaluationResult {
  assessmentId: string;
  scorePercent: number;
  passed: boolean;
  earnedPoints: number;
  maxPoints: number;
  details: QuestionEvaluationDetail[];
}

export type AcademyDirection = 'ltr' | 'rtl';

export const MissionAttemptRecordSchema = z.object({
  missionId: z.string(),
  timestampIso: z.string(),
  passed: z.boolean(),
  scorePercent: z.number().min(0).max(100),
  feedback: z.string(),
});
export type MissionAttemptRecord = z.infer<typeof MissionAttemptRecordSchema>;

export const AssessmentAttemptRecordSchema = z.object({
  assessmentId: z.string(),
  timestampIso: z.string(),
  passed: z.boolean(),
  scorePercent: z.number().min(0).max(100),
});
export type AssessmentAttemptRecord = z.infer<typeof AssessmentAttemptRecordSchema>;

export const AcademyProgressBundleSchema = z.object({
  version: z.literal(1),
  preferredLocale: z.string().default('en'),
  preferredDir: z.enum(['ltr', 'rtl']).default('ltr'),
  startedLessonIds: z.array(z.string()),
  completedLessonIds: z.array(z.string()),
  completedMissionIds: z.array(z.string()),
  missionAttempts: z.array(MissionAttemptRecordSchema),
  assessmentAttempts: z.array(AssessmentAttemptRecordSchema),
  completedScenarioIds: z.array(z.string()),
  scenarioCompletedSteps: z.record(z.string(), z.array(z.string())),
  bookmarkedArticleIds: z.array(z.string()),
  recentlyViewedArticleIds: z.array(z.string()),
  activeDays: z.array(z.string()),
  lastVisitedPathId: PathIdSchema.nullable(),
  lastVisitedLessonId: z.string().nullable(),
});
export type AcademyProgressBundle = z.infer<typeof AcademyProgressBundleSchema>;

export interface AcademyProgressMetricsSnapshot {
  completedLessonsCount: number;
  completedPathsCount: number;
  completedMissionsCount: number;
  completedMissionDomains: Record<MissionDomain, number>;
  completedMissionIds: string[];
  completedPathIds: PathId[];
  passedAssessmentsCount: number;
  completedScenariosCount: number;
  streakDays: number;
  totalRecordedActions: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'milestone' | 'domain' | 'mastery';
  criteriaSummary: string;
  evaluate: (snapshot: AcademyProgressMetricsSnapshot) => boolean;
}
