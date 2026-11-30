import { z } from 'zod';
import { DeviceIdSchema } from '@/types/device';

export const VerificationStatusSchema = z.enum([
  'verified',
  'approximate',
  'conceptual',
  'not-documented',
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const ComponentCategorySchema = z.enum([
  'enclosure',
  'display',
  'controls',
  'connectors',
  'wireless-optical',
  'expansion',
  'internal-pcb',
  'power',
]);
export type ComponentCategory = z.infer<typeof ComponentCategorySchema>;

export const ModelLayerIdSchema = z.enum([
  'exterior-case',
  'display',
  'buttons',
  'connectors',
  'mainboard',
  'internal-assembly',
  'expansion-hardware',
]);
export type ModelLayerId = z.infer<typeof ModelLayerIdSchema>;

export const CameraPresetIdSchema = z.enum([
  'iso',
  'front',
  'back',
  'left',
  'right',
  'top',
  'bottom',
]);
export type CameraPresetId = z.infer<typeof CameraPresetIdSchema>;

export const Vector3TupleSchema = z.tuple([z.number(), z.number(), z.number()]);
export type Vector3Tuple = z.infer<typeof Vector3TupleSchema>;

export const HardwareComponentMetaSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: ComponentCategorySchema,
  layerId: ModelLayerIdSchema,
  deviceProfile: DeviceIdSchema,
  description: z.string().min(1),
  location: z.string().min(1),
  specifications: z.array(z.string().min(1)).min(1),
  educationalExplanation: z.object({
    whatItIs: z.string().min(1),
    generalPurpose: z.string().min(1),
    deviceRole: z.string().min(1),
    relatedSubsystem: z.string().min(1),
    futureSimulationModule: z.string().min(1),
  }),
  sourceReference: z.string().min(1),
  documentationUrl: z.string().url().optional(),
  verificationStatus: VerificationStatusSchema,
  focusPosition: Vector3TupleSchema,
  focusDistance: z.number().positive(),
  explodeOffset: Vector3TupleSchema,
  capabilityId: z.string().min(1).optional(),
});
export type HardwareComponentMeta = z.infer<typeof HardwareComponentMetaSchema>;

export const SourceRepositoryRecordSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  formats: z.array(z.string().min(1)),
  license: z.string().min(1),
  notes: z.string().min(1),
});
export type SourceRepositoryRecord = z.infer<typeof SourceRepositoryRecordSchema>;

export const HardwareModelProvenanceSchema = z.object({
  deviceId: DeviceIdSchema,
  modelTitle: z.string().min(1),
  modelClassification: z.enum(['approximate-procedural-model', 'verified-cad-glb']),
  assetFormat: z.string().min(1),
  dimensionsMm: z.object({
    width: z.number().positive(),
    height: z.number().positive(),
    depth: z.number().positive(),
  }),
  dimensionsCertainty: VerificationStatusSchema,
  supportsExplodedView: z.boolean(),
  explodedViewNote: z.string().min(1),
  supportedLayers: z.array(ModelLayerIdSchema).min(1),
  sourceRepositories: z.array(SourceRepositoryRecordSchema).min(1),
  attributionNotice: z.string().min(1),
});
export type HardwareModelProvenance = z.infer<typeof HardwareModelProvenanceSchema>;

export interface LayerDefinition {
  id: ModelLayerId;
  label: string;
  description: string;
}

export interface CameraPresetDefinition {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  position: Vector3Tuple;
  target: Vector3Tuple;
}
