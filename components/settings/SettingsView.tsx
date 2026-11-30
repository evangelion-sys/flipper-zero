'use client';

import React, { useRef, useState } from 'react';
import { Download, RotateCcw, ShieldCheck, Upload } from 'lucide-react';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import {
  applyValidatedBackupBundle,
  exportFullBackupBundle,
  inspectBackupImportJson,
  type BackupPreviewSummary,
  type FlipperLabBackupBundle,
} from '@/core/storage/backupManager';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { PWAInstallButton } from '@/components/shared/PWAInstallControls';
import { DeviceSettingsForm } from '@/components/devices/shared/DeviceSettingsForm';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function SettingsView() {
  const selectedDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);

  const unitNotation = usePreferencesStore((state) => state.unitNotation);
  const gridDensity = usePreferencesStore((state) => state.gridDensity);
  const reducedMotion = usePreferencesStore((state) => state.reducedMotion);
  const showProvisionalNotices = usePreferencesStore((state) => state.showProvisionalNotices);
  const setUnitNotation = usePreferencesStore((state) => state.setUnitNotation);
  const setGridDensity = usePreferencesStore((state) => state.setGridDensity);
  const setReducedMotion = usePreferencesStore((state) => state.setReducedMotion);
  const setShowProvisionalNotices = usePreferencesStore(
    (state) => state.setShowProvisionalNotices,
  );
  const resetPreferences = usePreferencesStore((state) => state.resetPreferences);
  const hydratePreferences = usePreferencesStore((state) => state.hydratePreferences);

  const zeroSettings = useDeviceRuntimeStore((state) => state.zero.settings);
  const oneSettings = useDeviceRuntimeStore((state) => state.one.settings);
  const updateZeroSettings = useDeviceRuntimeStore((state) => state.updateZeroSettings);
  const resetZeroSettings = useDeviceRuntimeStore((state) => state.resetZeroSettings);
  const updateOneSettings = useDeviceRuntimeStore((state) => state.updateOneSettings);
  const resetOneSettings = useDeviceRuntimeStore((state) => state.resetOneSettings);
  const hydrateDeviceSettings = useDeviceRuntimeStore((state) => state.hydrateDeviceSettings);
  const fsNodes = useFilesystemStore((state) => state.nodes);
  const hydrateFromStorage = useFilesystemStore((state) => state.hydrateFromStorage);
  const resetFilesystem = useFilesystemStore((state) => state.resetFilesystem);
  const academyProgress = useAcademyStore((state) => state.progress);
  const hydrateAcademy = useAcademyStore((state) => state.hydrateAcademy);
  const protocolProgress = useProtocolProgressStore((state) => state.progress);
  const hydrateProgress = useProtocolProgressStore((state) => state.hydrateProgress);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmFsOpen, setConfirmFsOpen] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [exportBusy, setExportBusy] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [pendingRestore, setPendingRestore] = useState<{
    bundle: FlipperLabBackupBundle;
    summary: BackupPreviewSummary;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleResetAll = () => {
    resetPreferences();
    resetZeroSettings();
    resetOneSettings();
    setSelectedDeviceId('flipper-zero');
    setConfirmOpen(false);
    setNotice({ ok: true, text: 'Workspace and device preferences restored to defaults.' });
  };

  const handleResetFilesystem = () => {
    resetFilesystem();
    setConfirmFsOpen(false);
    setNotice({
      ok: true,
      text: 'Virtual filesystem restored to synthetic seed files and folders.',
    });
  };

  const handleExportFullBackup = async () => {
    setExportBusy(true);
    try {
      const { json, summary } = await exportFullBackupBundle({
        academy: academyProgress,
        protocolProgress,
        filesystemNodes: fsNodes,
        deviceSettings: { version: 1, zero: zeroSettings, one: oneSettings },
        workspacePrefs: {
          unitNotation,
          gridDensity,
          reducedMotion,
          showProvisionalNotices,
          selectedDeviceId,
        },
      });
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `flipper-lab-backup-v1-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice({
        ok: true,
        text: `Exported backup (${summary.academyLessonsCompleted} lessons, ${summary.snapshotsCount} snapshots, ${summary.vfsNodesCount} virtual files).`,
      });
    } finally {
      setExportBusy(false);
    }
  };

  const handleInspectBackupText = (raw: string) => {
    const res = inspectBackupImportJson(raw);
    if (!res.ok) {
      setPendingRestore(null);
      setNotice({ ok: false, text: res.error });
      return;
    }
    setPendingRestore({ bundle: res.bundle, summary: res.summary });
    setNotice({
      ok: true,
      text: 'Backup schema verified. Review the preview below and confirm restore when ready.',
    });
  };

  const handleBackupFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 5_000_000) {
      setNotice({ ok: false, text: 'Selected backup file exceeds the 5 MB safety limit.' });
      return;
    }
    const text = await file.text();
    setImportJsonText(text);
    handleInspectBackupText(text);
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    const result = await applyValidatedBackupBundle(pendingRestore.bundle, {
      onHydrateStores: () => {
        hydratePreferences();
        hydrateDeviceSettings();
        hydrateFromStorage();
        hydrateAcademy();
        hydrateProgress();
      },
      onApplySelectedDevice: (id) => setSelectedDeviceId(id),
    });
    if (!result.ok) {
      setNotice({ ok: false, text: result.error ?? 'Failed to restore backup.' });
      return;
    }
    setPendingRestore(null);
    setImportJsonText('');
    setNotice({
      ok: true,
      text: `Backup restored cleanly (${result.restoredSections.join(', ')}).`,
    });
  };

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Settings"
        description="Configure workspace preferences, virtual device settings, and versioned browser data backups."
        kicker="System Preferences"
        statusText="Persisted Locally"
        actions={<PWAInstallButton />}
      />

      {notice && (
        <div
          role="status"
          className={cn(
            'rounded-lg border bg-card px-4 py-3 text-sm flex items-center justify-between gap-4',
            notice.ok ? 'border-primary/50 text-emerald-300' : 'border-red-500/50 text-red-300',
          )}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <Tabs defaultValue="workspace" className="w-full">
        <TabsList>
          <TabsTrigger value="workspace">Workspace</TabsTrigger>
          <TabsTrigger value="zero">Flipper Zero</TabsTrigger>
          <TabsTrigger value="one">Flipper One</TabsTrigger>
          <TabsTrigger value="backup">Backup &amp; Portability</TabsTrigger>
        </TabsList>

        <TabsContent value="workspace" className="space-y-6">
          <div className="rounded-lg border border-border bg-card divide-y divide-border">
            <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">Default Virtual Device</div>
                <p className="text-xs text-muted-foreground">
                  Select which hardware profile is active in the workspace header.
                </p>
              </div>
              <div className="inline-flex items-center rounded-md border border-border bg-background p-0.5 shrink-0">
                {(['flipper-zero', 'flipper-one'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedDeviceId(id)}
                    aria-pressed={selectedDeviceId === id}
                    className={cn(
                      'px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      selectedDeviceId === id
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {id === 'flipper-zero' ? 'Flipper Zero' : 'Flipper One'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">Engineering Unit Notation</div>
                <p className="text-xs text-muted-foreground">
                  Display full SI units across specification tables and capability descriptors.
                </p>
              </div>
              <div className="inline-flex items-center rounded-md border border-border bg-background p-0.5 shrink-0">
                {(['si-engineering', 'compact'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setUnitNotation(mode)}
                    aria-pressed={unitNotation === mode}
                    className={cn(
                      'px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      unitNotation === mode
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {mode === 'si-engineering' ? 'SI Engineering' : 'Compact'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">Interface List Density</div>
                <p className="text-xs text-muted-foreground">
                  Adjust row spacing inside capability and profile inspection lists.
                </p>
              </div>
              <div className="inline-flex items-center rounded-md border border-border bg-background p-0.5 shrink-0">
                {(['comfortable', 'dense'] as const).map((density) => (
                  <button
                    key={density}
                    type="button"
                    onClick={() => setGridDensity(density)}
                    aria-pressed={gridDensity === density}
                    className={cn(
                      'px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer capitalize',
                      gridDensity === density
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {density}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <label htmlFor="pref-reduced-motion" className="text-sm font-medium text-foreground">
                  Reduced Motion
                </label>
                <p className="text-xs text-muted-foreground">
                  Disable route transition and boot-delay animations across the workspace.
                </p>
              </div>
              <Switch
                id="pref-reduced-motion"
                checked={reducedMotion}
                onCheckedChange={setReducedMotion}
              />
            </div>

            <div className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <label
                  htmlFor="pref-provisional-notices"
                  className="text-sm font-medium text-foreground"
                >
                  Show Provisional Hardware Disclosures
                </label>
                <p className="text-xs text-muted-foreground">
                  Highlight unfinalized or illustrative device metadata on profile views.
                </p>
              </div>
              <Switch
                id="pref-provisional-notices"
                checked={showProvisionalNotices}
                onCheckedChange={setShowProvisionalNotices}
              />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">
                  Reset Preferences &amp; Virtual Storage
                </div>
                <p className="text-xs text-muted-foreground">
                  Restore default device settings or reset the local virtual filesystem.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Dialog open={confirmFsOpen} onOpenChange={setConfirmFsOpen}>
                <DialogTrigger asChild>
                  <Button type="button" variant="outline" size="sm">
                    Reset Virtual Files
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Reset Virtual Filesystem</DialogTitle>
                    <DialogDescription>
                      This removes user-created folders and files and restores the initial synthetic
                      sample filesystem.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={() => setConfirmFsOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="button" variant="destructive" onClick={handleResetFilesystem}>
                      Confirm Reset
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogTrigger asChild>
                  <Button type="button" variant="outline" size="sm">
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore Defaults</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Restore Default Preferences</DialogTitle>
                    <DialogDescription>
                      This resets workspace and virtual device preferences to factory defaults.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="button" onClick={handleResetAll}>
                      Confirm Reset
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="zero">
          <div className="rounded-lg border border-border bg-card p-6">
            <DeviceSettingsForm
              device="zero"
              settings={zeroSettings}
              onUpdate={updateZeroSettings}
              onReset={resetZeroSettings}
            />
          </div>
        </TabsContent>

        <TabsContent value="one">
          <div className="rounded-lg border border-border bg-card p-6">
            <DeviceSettingsForm
              device="one"
              settings={oneSettings}
              onUpdate={updateOneSettings}
              onReset={resetOneSettings}
            />
          </div>
        </TabsContent>

        <TabsContent value="backup" className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="font-mono text-xs text-emerald-400">
                VERSIONED BACKUP &amp; DATA PORTABILITY (SCHEMA v1)
              </div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                Export or Restore Browser-Local Workspace Data
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                FLIPPER LAB stores all learning progress, virtual filesystem edits, device preferences,
                and IndexedDB simulation snapshots strictly in your browser. Clearing browser site
                data erases local state unless you export a backup first.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="button" onClick={handleExportFullBackup} disabled={exportBusy}>
                <Download className="h-4 w-4" />
                <span>{exportBusy ? 'Exporting Backup...' : 'Export Full Backup JSON'}</span>
              </Button>

              <input
                ref={backupFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleBackupFileSelected}
                className="hidden"
                aria-label="Select backup JSON file"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => backupFileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4" />
                <span>Load Backup File (.json)</span>
              </Button>
            </div>

            <div className="border-t border-border pt-5 space-y-3">
              <label htmlFor="backup-json-input" className="block text-xs font-medium text-foreground">
                Inspect &amp; Preview Backup JSON (max 5 MB; existing data preserved if invalid)
              </label>
              <textarea
                id="backup-json-input"
                rows={4}
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                placeholder='{"schemaVersion": 1, "product": "FLIPPER LAB", ...}'
                className="w-full rounded border border-border bg-background p-3 font-mono text-[11px] text-foreground"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!importJsonText.trim()}
                  onClick={() => handleInspectBackupText(importJsonText)}
                >
                  Inspect &amp; Preview Backup
                </Button>
                {importJsonText && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setImportJsonText('');
                      setPendingRestore(null);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {pendingRestore && (
              <div className="rounded-md border border-emerald-500/40 bg-background/80 p-4 space-y-3 text-xs">
                <div className="font-mono text-emerald-400">
                  VERIFIED BACKUP PREVIEW · v{pendingRestore.summary.appVersion} (Exported{' '}
                  {new Date(pendingRestore.summary.exportedAtIso).toLocaleString()})
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  <div>
                    <div className="text-muted-foreground">Academy Lessons</div>
                    <div className="text-foreground tabular-nums">
                      {pendingRestore.summary.academyLessonsCompleted}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Academy Missions</div>
                    <div className="text-foreground tabular-nums">
                      {pendingRestore.summary.academyMissionsCompleted}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Virtual Files</div>
                    <div className="text-foreground tabular-nums">
                      {pendingRestore.summary.vfsNodesCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Snapshots / Reports</div>
                    <div className="text-foreground tabular-nums">
                      {pendingRestore.summary.snapshotsCount} / {pendingRestore.summary.reportsCount}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="button" size="sm" onClick={handleConfirmRestore}>
                    Confirm &amp; Restore Backup
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPendingRestore(null)}
                  >
                    Cancel Restore
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
