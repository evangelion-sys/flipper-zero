import type { DeviceId } from '@/types/device';
import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import type { PlatformSnapshot } from '@/core/snapshots/SnapshotSchema';
import type { InvestigationTimelineEvent } from '@/core/diagnostics/DiagnosticsService';

export type ScenarioLifecycleStatus =
  | 'not-started'
  | 'initializing'
  | 'ready'
  | 'running'
  | 'paused'
  | 'failed'
  | 'completed'
  | 'resetting';

export const VALID_SCENARIO_TRANSITIONS: Record<
  ScenarioLifecycleStatus,
  readonly ScenarioLifecycleStatus[]
> = {
  'not-started': ['initializing'],
  initializing: ['ready', 'failed'],
  ready: ['running', 'resetting', 'not-started'],
  running: ['paused', 'completed', 'failed', 'resetting'],
  paused: ['running', 'failed', 'resetting'],
  failed: ['resetting', 'running'],
  completed: ['resetting'],
  resetting: ['ready', 'not-started', 'failed'],
};

export type ScenarioTaskTargetKind = 'simulation-module' | 'virtual-os' | 'knowledge-check';

export interface ScenarioTaskValidationResult {
  passed: boolean;
  feedback: string;
  failedConditionTriggered?: boolean;
}

export interface ScenarioExecutionContext {
  scenarioId: string;
  sessionsByModuleId: Map<string, SimulationSession>;
  kernel: VirtualOSKernel;
  knowledgeAnswers: Record<string, string>;
  kbArticlesViewed: string[];
  activeFaultIds: string[];
  hasGeneratedReport: boolean;
}

export interface ScenarioTaskDefinition {
  id: string;
  title: string;
  description: string;
  targetKind: ScenarioTaskTargetKind;
  deviceId: DeviceId;
  moduleId?: string;
  labType?: string;
  dependsOn?: string[];
  conditionalBranch?: {
    triggerOnTaskId: string;
    condition: 'failed' | 'completed';
    label: string;
  };
  hint: string;
  kbArticleId?: string;
  knowledgeQuestion?: {
    prompt: string;
    options: Array<{ id: string; label: string }>;
    correctOptionId: string;
    explanation: string;
  };
  failureConditions?: Array<{
    id: string;
    message: string;
    check: (ctx: ScenarioExecutionContext) => boolean;
  }>;
  validate: (ctx: ScenarioExecutionContext) => ScenarioTaskValidationResult;
}

export interface ScenarioModuleRequirement {
  moduleId: string;
  deviceId: DeviceId;
  seed?: number;
}

export interface AdvancedScenarioDefinition {
  id: string;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  title: string;
  summary: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced' | 'Capstone';
  estimatedMinutes: number;
  primaryDeviceId: DeviceId;
  objectives: string[];
  requiredCapabilities: string[];
  requiredModules: ScenarioModuleRequirement[];
  usesVirtualOS: boolean;
  initialFaultIds: string[];
  availableFaultIds: string[];
  kbArticleIds: string[];
  recoveryStrategy: string;
  safetyBoundary: string;
  completionCriteria: string;
  setupFixtures: (ctx: ScenarioExecutionContext) => Promise<void> | void;
  tasks: ScenarioTaskDefinition[];
}

export interface ScenarioTaskRuntimeState {
  taskId: string;
  status: 'locked' | 'available' | 'completed' | 'failed';
  attempts: number;
  lastFeedback: string | null;
  completedAtMs: number | null;
}

export interface ScenarioRunState {
  scenarioId: string;
  status: ScenarioLifecycleStatus;
  errorMessage: string | null;
  startedAtMs: number | null;
  completedAtMs: number | null;
  taskStates: Record<string, ScenarioTaskRuntimeState>;
  activeFaultIds: string[];
  snapshots: PlatformSnapshot[];
  timeline: InvestigationTimelineEvent[];
  kbArticlesViewed: string[];
  knowledgeAnswers: Record<string, string>;
  hasGeneratedReport: boolean;
}
