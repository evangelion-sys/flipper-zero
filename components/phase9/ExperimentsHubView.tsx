'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Download,
  FileText,
  FlaskConical,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import type { PlatformSnapshot } from '@/core/snapshots/SnapshotSchema';
import {
  sharedReportGenerator,
  type InvestigationReport,
} from '@/core/diagnostics/InvestigationReportGenerator';
import {
  sharedSandboxManager,
  type SandboxMetadataRecord,
} from '@/core/sandbox/SandboxManager';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { Button } from '@/components/ui/button';

export function ExperimentsHubView() {
  const [snapshots, setSnapshots] = useState<PlatformSnapshot[]>([]);
  const [reports, setReports] = useState<InvestigationReport[]>([]);
  const [sandboxRecords, setSandboxRecords] = useState<SandboxMetadataRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadArtifacts = async () => {
    setLoading(true);
    try {
      const [snaps, rpts, sbxs] = await Promise.all([
        sharedSnapshotManager.listPersistedSnapshots(),
        sharedReportGenerator.listPersistedReports(),
        sharedSandboxManager.listPersistedSandboxRecords(),
      ]);
      setSnapshots(snaps);
      setReports(rpts);
      setSandboxRecords(sbxs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    void Promise.all([
      sharedSnapshotManager.listPersistedSnapshots(),
      sharedReportGenerator.listPersistedReports(),
      sharedSandboxManager.listPersistedSandboxRecords(),
    ]).then(([snaps, rpts, sbxs]) => {
      if (!active) return;
      setSnapshots(snaps);
      setReports(rpts);
      setSandboxRecords(sbxs);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const downloadContent = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Saved Experiments & Investigation Artifacts"
        description="Local IndexedDB repository of saved simulation snapshots, isolated sandbox runs, and evidence-backed investigation reports."
        kicker="Learning Environment · Phase 9 Persistence"
        statusText={loading ? 'Loading IndexedDB artifacts...' : `${snapshots.length} Snapshots · ${reports.length} Reports`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void loadArtifacts()}>
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </Button>
            <Button asChild size="sm">
              <Link href="/sandbox">
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Launch Isolated Sandbox</span>
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Saved Snapshots */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-foreground">
                Saved State Snapshots ({snapshots.length})
              </h2>
            </div>
            <Link href="/sandbox" className="text-xs text-emerald-400 hover:underline">
              Create in Sandbox
            </Link>
          </div>

          {snapshots.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded">
              No persisted snapshots yet. Save a checkpoint inside Scenarios or Isolated Sandbox.
            </div>
          ) : (
            <div className="divide-y divide-border rounded border border-border bg-background/60 max-h-80 overflow-y-auto">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-medium text-foreground truncate">{snap.label}</div>
                    <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {snap.scope} · {snap.deviceId} · {new Date(snap.createdAtMs).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        downloadContent(
                          JSON.stringify(snap, null, 2),
                          `${snap.id}.json`,
                          'application/json',
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      <span>JSON</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await sharedSnapshotManager.deletePersistedSnapshot(snap.id);
                        await loadArtifacts();
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Saved Investigation Reports */}
        <section className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-foreground">
                Investigation Reports ({reports.length})
              </h2>
            </div>
            <Link href="/scenarios" className="text-xs text-emerald-400 hover:underline">
              Open Scenarios
            </Link>
          </div>

          {reports.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded">
              No investigation reports persisted yet. Generate a report inside a Scenario or Sandbox.
            </div>
          ) : (
            <div className="divide-y divide-border rounded border border-border bg-background/60 max-h-80 overflow-y-auto">
              {reports.map((rpt) => (
                <div
                  key={rpt.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-medium text-foreground truncate">{rpt.title}</div>
                    <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {rpt.validationResults.passedCount}/{rpt.validationResults.totalChecks} checks ·{' '}
                      {rpt.evidenceDiffs.length} diffs ·{' '}
                      {new Date(rpt.generatedAtIso).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        downloadContent(
                          sharedReportGenerator.toMarkdown(rpt),
                          `${rpt.id}.md`,
                          'text/markdown',
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      <span>MD</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        downloadContent(
                          JSON.stringify(rpt, null, 2),
                          `${rpt.id}.json`,
                          'application/json',
                        )
                      }
                    >
                      <Download className="h-3 w-3" />
                      <span>JSON</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Historical Sandbox Records */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-3 text-xs">
        <h2 className="font-display text-base font-semibold text-foreground">
          Sandbox Launch History ({sandboxRecords.length})
        </h2>
        {sandboxRecords.length === 0 ? (
          <div className="py-5 text-center text-muted-foreground border border-dashed border-border rounded">
            No sandbox launches recorded in IndexedDB yet.
          </div>
        ) : (
          <div className="grid gap-2 md:grid-cols-3">
            {sandboxRecords.map((rec) => (
              <div
                key={rec.id}
                className="rounded border border-border bg-background/60 p-3 space-y-1"
              >
                <div className="font-medium text-foreground">{rec.title}</div>
                <div className="font-mono text-[11px] text-emerald-400">
                  {rec.deviceId} · seed {rec.seed}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground truncate">
                  Modules: {rec.moduleIds.join(', ') || 'Virtual OS'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
