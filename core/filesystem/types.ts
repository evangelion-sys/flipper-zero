import { z } from 'zod';

export const FsNodeKindSchema = z.enum(['folder', 'file']);
export type FsNodeKind = z.infer<typeof FsNodeKindSchema>;

export const FsFileTypeSchema = z.enum([
  'text',
  'markdown',
  'config',
  'log',
  'subghz-fixture',
  'nfc-fixture',
]);
export type FsFileType = z.infer<typeof FsFileTypeSchema>;

export const FsNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(64),
  parentId: z.string().nullable(),
  kind: FsNodeKindSchema,
  fileType: FsFileTypeSchema.optional(),
  content: z.string().max(32768).optional(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  readOnly: z.boolean().default(false),
});
export type FsNode = z.infer<typeof FsNodeSchema>;

export const VirtualFsSnapshotSchema = z.object({
  version: z.literal(1),
  nodes: z.array(FsNodeSchema).min(1),
});
export type VirtualFsSnapshot = z.infer<typeof VirtualFsSnapshotSchema>;

export interface FsOperationResult<T = FsNode> {
  ok: boolean;
  data?: T;
  error?: string;
}
