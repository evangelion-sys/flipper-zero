import { z } from 'zod';
import type { DeviceId } from '@/types/device';

export const ProtocolLabIdSchema = z.enum([
  'subghz',
  'nfc',
  'rfid',
  'infrared',
  'ibutton',
  'ble',
]);
export type ProtocolLabId = z.infer<typeof ProtocolLabIdSchema>;

export const ChallengeDifficultySchema = z.enum(['beginner', 'intermediate', 'advanced']);
export type ChallengeDifficulty = z.infer<typeof ChallengeDifficultySchema>;

export interface ProtocolLabMetadata {
  id: ProtocolLabId;
  moduleId: string;
  slug: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  frequencyOrBus: string;
  defaultDeviceId: DeviceId;
  requiredCapabilities: string[];
  capabilityAlternatives?: string[];
  accentLabel: string;
  safetyBoundarySummary: string;
  prohibitedActions: string[];
  hardwareVsSimulatorNote: {
    hardwareCapability: string;
    simulatorCapability: string;
    implementedScope: string;
  };
}

export interface FundamentalsSection {
  id: string;
  title: string;
  summary: string;
  keyTerms: Array<{ term: string; definition: string }>;
}

export interface LabChallengeDefinition {
  id: string;
  labId: ProtocolLabId;
  title: string;
  difficulty: ChallengeDifficulty;
  learningObjective: string;
  instructions: string[];
  startingConfigSummary: string;
  expectedOutcome: string;
  solutionExplanation: string;
  validate: (moduleState: Record<string, unknown>) => {
    passed: boolean;
    feedback: string;
  };
}

export const ElectronicsLabIdSchema = z.enum([
  'workbench',
  'gpio',
  'uart',
  'spi',
  'i2c',
  'usb',
  'logic-analyzer',
]);
export type ElectronicsLabId = z.infer<typeof ElectronicsLabIdSchema>;

export const AnyLabIdSchema = z.union([
  ProtocolLabIdSchema,
  ElectronicsLabIdSchema,
  z.literal('network-os'),
]);
export type AnyLabId = z.infer<typeof AnyLabIdSchema>;

export const ExperimentHistoryEntrySchema = z.object({
  id: z.string(),
  labId: AnyLabIdSchema,
  deviceId: z.enum(['flipper-zero', 'flipper-one']),
  timestampIso: z.string(),
  seed: z.number().int(),
  actionSummary: z.string(),
  configSnapshot: z.record(z.string(), z.unknown()),
  synthetic: z.literal(true),
});

export type ExperimentHistoryEntry = z.infer<typeof ExperimentHistoryEntrySchema>;

export const ProtocolProgressBundleSchema = z.object({
  version: z.literal(1),
  selectedDifficulty: z.union([ChallengeDifficultySchema, z.literal('all')]),
  completedLessons: z.record(z.string(), z.array(z.string())),
  completedChallenges: z.record(z.string(), z.array(z.string())),
  unlockedMilestones: z.array(z.string()),
  history: z.array(ExperimentHistoryEntrySchema),
});

export type ProtocolProgressBundle = z.infer<typeof ProtocolProgressBundleSchema>;

export interface TimelineEventItem {
  step: number;
  timeUs: number;
  actor: string;
  label: string;
  detail: string;
}

export interface WaveformPoint {
  index: number;
  timeUs: number;
  amplitude: number;
  bitValue?: 0 | 1;
  frequencyMhz?: number;
}
