import { z } from 'zod';

export const DeviceIdSchema = z.enum(['flipper-zero', 'flipper-one']);
export type DeviceId = z.infer<typeof DeviceIdSchema>;

export const CapabilityCategorySchema = z.enum([
  'rf',
  'contactless',
  'wired',
  'compute',
  'expansion',
  'system',
]);
export type CapabilityCategory = z.infer<typeof CapabilityCategorySchema>;

export const CertaintyStatusSchema = z.enum(['verified-reference', 'provisional', 'unimplemented']);
export type CertaintyStatus = z.infer<typeof CertaintyStatusSchema>;

export const CapabilityDescriptorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: CapabilityCategorySchema,
  summary: z.string().min(1),
  targetRoute: z.string().min(1),
  certainty: CertaintyStatusSchema,
  phaseAvailability: z.enum(['phase-2', 'phase-3', 'future-phase']),
  safetyBoundary: z.string().min(1),
});
export type CapabilityDescriptor = z.infer<typeof CapabilityDescriptorSchema>;

export const DisplayProfileSchema = z.object({
  type: z.string().min(1),
  resolution: z.string().min(1),
  aspectNote: z.string().min(1),
  certainty: CertaintyStatusSchema,
});
export type DisplayProfile = z.infer<typeof DisplayProfileSchema>;

export const HardwareReferenceSchema = z.object({
  processorSummary: z.string().min(1),
  architectureSummary: z.string().min(1),
  memorySummary: z.string().min(1),
  storageSummary: z.string().min(1),
  connectivitySummary: z.string().min(1),
  certainty: CertaintyStatusSchema,
  referenceDisclosure: z.string().min(1),
});
export type HardwareReference = z.infer<typeof HardwareReferenceSchema>;

export const OperatingEnvironmentMetaSchema = z.object({
  environmentName: z.string().min(1),
  executionModel: z.string().min(1),
  filesystemModel: z.string().min(1),
  certainty: CertaintyStatusSchema,
  notes: z.string().min(1),
});
export type OperatingEnvironmentMeta = z.infer<typeof OperatingEnvironmentMetaSchema>;

export const ExpansionMetaSchema = z.object({
  supported: z.boolean(),
  interfaces: z.array(z.string()),
  notes: z.string().min(1),
  certainty: CertaintyStatusSchema,
});
export type ExpansionMeta = z.infer<typeof ExpansionMetaSchema>;

export const SimulationModuleRefSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  capabilityId: z.string().min(1),
  plannedPhase: z.enum(['phase-2', 'phase-3', 'future-phase']),
  status: z.literal('unimplemented'),
});
export type SimulationModuleRef = z.infer<typeof SimulationModuleRefSchema>;

export const DeviceProfileSchema = z.object({
  id: DeviceIdSchema,
  slug: z.enum(['zero', 'one']),
  name: z.string().min(1),
  codeName: z.string().min(1),
  tagline: z.string().min(1),
  formFactor: z.string().min(1),
  summary: z.string().min(1),
  display: DisplayProfileSchema,
  hardware: HardwareReferenceSchema,
  operatingEnvironment: OperatingEnvironmentMetaSchema,
  expansion: ExpansionMetaSchema,
  capabilityIds: z.array(z.string().min(1)).min(1),
  plannedModules: z.array(SimulationModuleRefSchema).min(1),
});
export type DeviceProfile = z.infer<typeof DeviceProfileSchema>;
