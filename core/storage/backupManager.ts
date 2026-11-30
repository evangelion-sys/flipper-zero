import { z } from 'zod';
import {
  AcademyProgressBundleSchema,
  type AcademyProgressBundle,
} from '@/core/academy/types';
import {
  ProtocolProgressBundleSchema,
  type ProtocolProgressBundle,
} from '@/core/protocol-labs/types';
import { VirtualFsSnapshotSchema, type FsNode } from '@/core/filesystem/types';
import {
  PersistedDeviceSettingsBundleSchema,
  type PersistedDeviceSettingsBundle,
} from '@/core/devices/runtime/types';
import {
  PlatformSnapshotSchema,
  type PlatformSnapshot,
} from '@/core/snapshots/SnapshotSchema';
import {
  InvestigationReportSchema,
  type InvestigationReport,
} from '@/core/diagnostics/InvestigationReportGenerator';
import {
  listArtifactRecords,
  putArtifactRecord,
  STORE_NAMES,
} from '@/core/storage/indexedDbStore';
import {
  readPersistedJson,
  sanitizeDiagnosticsPayload,
  writePersistedJson,
} from '@/core/storage/localPersistence';
import { APP_VERSION } from '@/core/diagnostics/DiagnosticsService';
import { ACADEMY_STORAGE_KEY, DEFAULT_ACADEMY_PROGRESS } from '@/stores/useAcademyStore';
import { PROTOCOL_PROGRESS_STORAGE_KEY } from '@/stores/useProtocolProgressStore';

export const BACKUP_SCHEMA_VERSION = 1 as const;
export const MAX_BACKUP_IMPORT_BYTES = 5_000_000;

const DEVICE_SETTINGS_KEY = 'flipper_lab_device_settings_v1';
const PREFERENCES_KEY = 'flipper_lab_workspace_prefs_v1';
const VFS_STORAGE_KEY = 'flipper_lab_vfs_v1';

export const WorkspacePrefsBackupSchema = z.object({
  unitNotation: z.enum(['si-engineering', 'compact']),
  gridDensity: z.enum(['comfortable', 'dense']),
  reducedMotion: z.boolean(),
  showProvisionalNotices: z.boolean(),
  selectedDeviceId: z.enum(['flipper-zero', 'flipper-one']).optional(),
});

export type WorkspacePrefsBackup = z.infer<typeof WorkspacePrefsBackupSchema>;

export const FlipperLabBackupSchema = z.object({
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  product: z.literal('FLIPPER LAB'),
  appVersion: z.string().min(1),
  exportedAtIso: z.string().min(1),
  data: z.object({
    academy: AcademyProgressBundleSchema.optional(),
    protocolProgress: ProtocolProgressBundleSchema.optional(),
    filesystem: VirtualFsSnapshotSchema.optional(),
    deviceSettings: PersistedDeviceSettingsBundleSchema.optional(),
    workspacePrefs: WorkspacePrefsBackupSchema.optional(),
    snapshots: z.array(PlatformSnapshotSchema).max(60).optional(),
    reports: z.array(InvestigationReportSchema).max(30).optional(),
  }),
});

export type FlipperLabBackupBundle = z.infer<typeof FlipperLabBackupSchema>;

export interface BackupPreviewSummary {
  appVersion: string;
  exportedAtIso: string;
  academyLessonsCompleted: number;
  academyMissionsCompleted: number;
  academyScenariosCompleted: number;
  protocolExperimentsCount: number;
  vfsNodesCount: number;
  snapshotsCount: number;
  reportsCount: number;
  includesDeviceSettings: boolean;
  includesWorkspacePrefs: boolean;
}

export async function exportFullBackupBundle(currentState?: {
  academy?: AcademyProgressBundle;
  protocolProgress?: ProtocolProgressBundle;
  filesystemNodes?: FsNode[];
  deviceSettings?: PersistedDeviceSettingsBundle;
  workspacePrefs?: WorkspacePrefsBackup;
}): Promise<{ bundle: FlipperLabBackupBundle; json: string; summary: BackupPreviewSummary }> {
  const [snapshots, reports] = await Promise.all([
    listArtifactRecords(STORE_NAMES.snapshots, PlatformSnapshotSchema),
    listArtifactRecords(STORE_NAMES.reports, InvestigationReportSchema),
  ]);

  const academy =
    currentState?.academy ??
    readPersistedJson(ACADEMY_STORAGE_KEY, AcademyProgressBundleSchema, DEFAULT_ACADEMY_PROGRESS);

  const protocolProgress =
    currentState?.protocolProgress ??
    readPersistedJson(PROTOCOL_PROGRESS_STORAGE_KEY, ProtocolProgressBundleSchema, {
      version: 1,
      selectedDifficulty: 'all',
      completedLessons: {},
      completedChallenges: {},
      unlockedMilestones: [],
      history: [],
    });

  const rawVfs = currentState?.filesystemNodes
    ? { version: 1 as const, nodes: currentState.filesystemNodes }
    : readPersistedJson(VFS_STORAGE_KEY, VirtualFsSnapshotSchema, { version: 1 as const, nodes: [] });
  const filesystem = rawVfs.nodes.length > 0 ? rawVfs : undefined;

  const deviceSettings = currentState?.deviceSettings;
  const workspacePrefs = currentState?.workspacePrefs;

  const rawBundle: FlipperLabBackupBundle = sanitizeDiagnosticsPayload({
    schemaVersion: BACKUP_SCHEMA_VERSION,
    product: 'FLIPPER LAB',
    appVersion: APP_VERSION,
    exportedAtIso: new Date().toISOString(),
    data: {
      academy,
      protocolProgress,
      filesystem,
      deviceSettings,
      workspacePrefs,
      snapshots,
      reports,
    },
  });

  const bundle = FlipperLabBackupSchema.parse(rawBundle);
  const json = JSON.stringify(bundle, null, 2);

  return {
    bundle,
    json,
    summary: summarizeBackupBundle(bundle),
  };
}

export function summarizeBackupBundle(bundle: FlipperLabBackupBundle): BackupPreviewSummary {
  return {
    appVersion: bundle.appVersion,
    exportedAtIso: bundle.exportedAtIso,
    academyLessonsCompleted: bundle.data.academy?.completedLessonIds.length ?? 0,
    academyMissionsCompleted: bundle.data.academy?.completedMissionIds.length ?? 0,
    academyScenariosCompleted: bundle.data.academy?.completedScenarioIds.length ?? 0,
    protocolExperimentsCount: bundle.data.protocolProgress?.history.length ?? 0,
    vfsNodesCount: bundle.data.filesystem?.nodes.length ?? 0,
    snapshotsCount: bundle.data.snapshots?.length ?? 0,
    reportsCount: bundle.data.reports?.length ?? 0,
    includesDeviceSettings: Boolean(bundle.data.deviceSettings),
    includesWorkspacePrefs: Boolean(bundle.data.workspacePrefs),
  };
}

export function inspectBackupImportJson(rawJson: string):
  | { ok: true; bundle: FlipperLabBackupBundle; summary: BackupPreviewSummary }
  | { ok: false; error: string } {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'Backup payload is empty.' };
  }
  if (rawJson.length > MAX_BACKUP_IMPORT_BYTES) {
    return {
      ok: false,
      error: 'Backup payload exceeds the 5 MB browser import safety limit.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Existing workspace data was left untouched.' };
  }

  const version = (parsed as { schemaVersion?: unknown })?.schemaVersion;
  if (version !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported backup schemaVersion (${String(version ?? 'missing')}). Expected v${BACKUP_SCHEMA_VERSION}.`,
    };
  }

  const validated = FlipperLabBackupSchema.safeParse(parsed);
  if (!validated.success) {
    const issue = validated.error.issues[0];
    return {
      ok: false,
      error: `Backup schema mismatch at '${issue?.path.join('.') || 'root'}': ${issue?.message ?? 'Invalid backup structure'}. Existing data was preserved.`,
    };
  }

  return {
    ok: true,
    bundle: validated.data,
    summary: summarizeBackupBundle(validated.data),
  };
}

export async function applyValidatedBackupBundle(
  bundle: FlipperLabBackupBundle,
  callbacks?: {
    onHydrateStores?: () => void;
    onApplySelectedDevice?: (id: 'flipper-zero' | 'flipper-one') => void;
  },
): Promise<{
  ok: boolean;
  restoredSections: string[];
  error?: string;
}> {
  const revalidated = FlipperLabBackupSchema.safeParse(bundle);
  if (!revalidated.success) {
    return {
      ok: false,
      restoredSections: [],
      error: 'Backup validation failed before write; existing data preserved.',
    };
  }

  const data = revalidated.data.data;
  const restoredSections: string[] = [];

  if (data.academy) {
    writePersistedJson(ACADEMY_STORAGE_KEY, AcademyProgressBundleSchema, data.academy);
    restoredSections.push('Academy Progress');
  }
  if (data.protocolProgress) {
    writePersistedJson(
      PROTOCOL_PROGRESS_STORAGE_KEY,
      ProtocolProgressBundleSchema,
      data.protocolProgress,
    );
    restoredSections.push('Protocol & Lab History');
  }
  if (data.filesystem) {
    writePersistedJson(VFS_STORAGE_KEY, VirtualFsSnapshotSchema, data.filesystem);
    restoredSections.push('Virtual Filesystem');
  }
  if (data.deviceSettings) {
    writePersistedJson(DEVICE_SETTINGS_KEY, PersistedDeviceSettingsBundleSchema, data.deviceSettings);
    restoredSections.push('Virtual Device Settings');
  }
  if (data.workspacePrefs) {
    const { selectedDeviceId, ...prefsOnly } = data.workspacePrefs;
    writePersistedJson(
      PREFERENCES_KEY,
      WorkspacePrefsBackupSchema.omit({ selectedDeviceId: true }),
      prefsOnly,
    );
    if (selectedDeviceId) {
      callbacks?.onApplySelectedDevice?.(selectedDeviceId);
    }
    restoredSections.push('Workspace Preferences');
  }

  if (data.snapshots && data.snapshots.length > 0) {
    for (const snap of data.snapshots) {
      await putArtifactRecord(STORE_NAMES.snapshots, PlatformSnapshotSchema, snap, 60);
    }
    restoredSections.push(`${data.snapshots.length} Snapshot(s)`);
  }

  if (data.reports && data.reports.length > 0) {
    for (const rpt of data.reports) {
      await putArtifactRecord(STORE_NAMES.reports, InvestigationReportSchema, rpt, 30);
    }
    restoredSections.push(`${data.reports.length} Report(s)`);
  }

  callbacks?.onHydrateStores?.();

  return { ok: true, restoredSections };
}
