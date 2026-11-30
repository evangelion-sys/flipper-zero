'use client';

import React, { useMemo, useState } from 'react';
import {
  Camera,
  Download,
  GitCompare,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import type {
  PlatformSnapshot,
  RecordedAction,
  SnapshotDiffItem,
} from '@/core/snapshots/SnapshotSchema';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface SnapshotManagerPanelProps {
  snapshots: PlatformSnapshot[];
  currentActionTrace: RecordedAction[];
  onCaptureSnapshot: (label: string) => Promise<void>;
  onRestoreSnapshot: (snapshot: PlatformSnapshot) => Promise<{
    ok: boolean;
    replayedActions: number;
    error?: string;
  }>;
  onReplayTrace: (
    actions: RecordedAction[],
    onStep: (index: number, action: RecordedAction) => void,
  ) => Promise<number>;
}

export function SnapshotManagerPanel({
  snapshots,
  currentActionTrace,
  onCaptureSnapshot,
  onRestoreSnapshot,
  onReplayTrace,
}: SnapshotManagerPanelProps) {
  const [labelInput, setLabelInput] = useState('');
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [compareBeforeId, setCompareBeforeId] = useState<string>('');
  const [compareAfterId, setCompareAfterId] = useState<string>('');
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replayBusy, setReplayBusy] = useState(false);

  const initialSnapshot = useMemo(
    () => snapshots.find((s) => s.kind === 'initial') ?? snapshots[snapshots.length - 1],
    [snapshots],
  );
  const latestSnapshot = snapshots[0];

  const effectiveBefore =
    snapshots.find((s) => s.id === compareBeforeId) ?? initialSnapshot;
  const effectiveAfter =
    snapshots.find((s) => s.id === compareAfterId) ?? latestSnapshot;

  const diffs = useMemo<SnapshotDiffItem[]>(() => {
    if (!effectiveBefore || !effectiveAfter) return [];
    if (effectiveBefore.id === effectiveAfter.id) return [];
    return sharedSnapshotManager.diffSnapshots(effectiveBefore, effectiveAfter);
  }, [effectiveBefore, effectiveAfter]);

  const handleSaveCheckpoint = async () => {
    const label = labelInput.trim() || `Checkpoint ${snapshots.length + 1}`;
    await onCaptureSnapshot(label);
    setLabelInput('');
    setStatusMsg({ ok: true, text: `Saved checkpoint "${label}" to IndexedDB.` });
  };

  const handleExportJson = (snap: PlatformSnapshot) => {
    const json = JSON.stringify(snap, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snap.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async () => {
    const validation = sharedSnapshotManager.validateImportJson(importText);
    if (!validation.ok) {
      setStatusMsg({ ok: false, text: validation.error });
      return;
    }
    const res = await onRestoreSnapshot(validation.snapshot);
    if (res.ok) {
      setImportText('');
      setShowImport(false);
      setStatusMsg({
        ok: true,
        text: `Validated & restored imported snapshot "${validation.snapshot.label}".`,
      });
    } else {
      setStatusMsg({ ok: false, text: res.error ?? 'Failed to apply imported snapshot.' });
    }
  };

  const handleReplay = async () => {
    if (currentActionTrace.length === 0) {
      setStatusMsg({ ok: false, text: 'No recorded actions yet to replay deterministically.' });
      return;
    }
    setReplayBusy(true);
    setReplayIndex(0);
    try {
      const count = await onReplayTrace(currentActionTrace, (idx) => {
        setReplayIndex(idx + 1);
      });
      setStatusMsg({
        ok: true,
        text: `Deterministic replay executed ${count} action(s) from baseline.`,
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Deterministic replay failed.',
      });
    } finally {
      setReplayBusy(false);
    }
  };

  return (
    <section
      aria-label="Snapshot manager and deterministic replay"
      className="rounded-lg border border-border bg-card p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <div className="font-mono text-xs text-emerald-400">
            SNAPSHOTS &amp; DETERMINISTIC REPLAY
          </div>
          <h3 className="font-display text-base font-semibold text-foreground mt-0.5">
            State Checkpoints, Diff Comparison &amp; Schema-Validated Imports
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={replayBusy || currentActionTrace.length === 0}
            onClick={handleReplay}
          >
            <Play className="h-3.5 w-3.5" />
            <span>
              {replayBusy
                ? `Replaying ${replayIndex ?? 0}/${currentActionTrace.length}...`
                : `Replay Trace (${currentActionTrace.length})`}
            </span>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowImport((v) => !v)}>
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON</span>
          </Button>
        </div>
      </div>

      {/* Create Checkpoint */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          aria-label="Checkpoint snapshot label"
          placeholder="Checkpoint label (e.g., After fixing PA7)..."
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          className="flex-1 min-w-[200px] h-9 rounded border border-border bg-background px-3 text-xs text-foreground"
        />
        <Button size="sm" onClick={handleSaveCheckpoint}>
          <Camera className="h-3.5 w-3.5" />
          <span>Save Checkpoint</span>
        </Button>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={cn(
            'rounded border px-3 py-2 text-xs font-mono',
            statusMsg.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-950/20 text-red-300',
          )}
        >
          {statusMsg.text}
        </div>
      )}

      {showImport && (
        <div className="rounded border border-border bg-background p-3 space-y-2 text-xs">
          <label className="block font-mono text-muted-foreground">
            Paste Snapshot JSON (schemaVersion: 1 enforced; corrupted payloads rejected)
          </label>
          <textarea
            aria-label="Snapshot import JSON"
            rows={5}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"schemaVersion": 1, ...}'
            className="w-full rounded border border-border bg-card p-2 font-mono text-[11px] text-foreground"
          />
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleImportSubmit}>
              <span>Validate &amp; Restore Snapshot</span>
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowImport(false)}>
              <span>Cancel</span>
            </Button>
          </div>
        </div>
      )}

      {/* Snapshot List */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-foreground">
          Captured State Snapshots ({snapshots.length})
        </div>
        {snapshots.length === 0 ? (
          <div className="py-5 text-center text-xs text-muted-foreground border border-dashed border-border rounded">
            No snapshots captured yet.
          </div>
        ) : (
          <div className="divide-y divide-border rounded border border-border bg-background/60 max-h-64 overflow-y-auto">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] uppercase text-emerald-400">
                      {snap.kind}
                    </span>
                    <span className="font-medium text-foreground truncate">{snap.label}</span>
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {new Date(snap.createdAtMs).toLocaleTimeString()} · {snap.sessions.length} module(s) ·{' '}
                    {snap.activeFaultIds.length} active fault(s) · {snap.actionTrace.length} action(s)
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const res = await onRestoreSnapshot(snap);
                      setStatusMsg({
                        ok: res.ok,
                        text: res.ok
                          ? `Restored "${snap.label}" (${res.replayedActions} module actions replayed).`
                          : res.error ?? 'Restore failed.',
                      });
                    }}
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Restore</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleExportJson(snap)}
                    aria-label={`Export ${snap.label} JSON`}
                  >
                    <Download className="h-3 w-3" />
                    <span>JSON</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Diff Comparison */}
      {snapshots.length >= 2 && (
        <div className="border-t border-border pt-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <GitCompare className="h-3.5 w-3.5 text-emerald-400" />
              <span>Snapshot Diff Comparison ({diffs.length} change(s))</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Before snapshot"
                value={effectiveBefore?.id ?? ''}
                onChange={(e) => setCompareBeforeId(e.target.value)}
                className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground max-w-[180px]"
              >
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    Before: {s.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="After snapshot"
                value={effectiveAfter?.id ?? ''}
                onChange={(e) => setCompareAfterId(e.target.value)}
                className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground max-w-[180px]"
              >
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    After: {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {diffs.length === 0 ? (
            <div className="rounded border border-border bg-background/60 px-3 py-2 text-muted-foreground font-mono">
              No state differences detected between selected snapshots.
            </div>
          ) : (
            <div className="divide-y divide-border rounded border border-border bg-background/60 max-h-52 overflow-y-auto font-mono text-[11px]">
              {diffs.map((d, idx) => (
                <div key={`${d.area}-${d.target}-${d.field}-${idx}`} className="px-3 py-2 grid gap-1 sm:grid-cols-12">
                  <span className="sm:col-span-4 text-sky-300 truncate">
                    [{d.area}] {d.target}.{d.field}
                  </span>
                  <span className="sm:col-span-4 text-amber-300 truncate">- {d.before}</span>
                  <span className="sm:col-span-4 text-emerald-300 truncate">+ {d.after}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
