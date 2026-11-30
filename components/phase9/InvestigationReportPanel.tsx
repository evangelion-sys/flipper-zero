'use client';

import React, { useState } from 'react';
import { FileText, Download, RefreshCw } from 'lucide-react';
import {
  sharedReportGenerator,
  type InvestigationReport,
} from '@/core/diagnostics/InvestigationReportGenerator';
import { Button } from '@/components/ui/button';

export function InvestigationReportPanel({
  report,
  onGenerateReport,
}: {
  report: InvestigationReport | null;
  onGenerateReport: () => Promise<InvestigationReport>;
}) {
  const [busy, setBusy] = useState(false);

  const handleGenerate = async () => {
    setBusy(true);
    try {
      await onGenerateReport();
    } finally {
      setBusy(false);
    }
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Investigation report"
      className="rounded-lg border border-border bg-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-emerald-400" />
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">
              Evidence-Backed Investigation Report
            </h3>
            <p className="text-xs text-muted-foreground">
              Synthesized solely from actual session actions, fault status, validation outcomes, and state diffs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={busy} onClick={handleGenerate}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{report ? 'Regenerate Report' : 'Generate Report'}</span>
          </Button>
          {report && (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  downloadFile(
                    sharedReportGenerator.toMarkdown(report),
                    `${report.id}.md`,
                    'text/markdown',
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                <span>Markdown</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadFile(
                    JSON.stringify(report, null, 2),
                    `${report.id}.json`,
                    'application/json',
                  )
                }
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {!report ? (
        <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded space-y-2">
          <p>No report generated yet for this session.</p>
          <p>Click &ldquo;Generate Report&rdquo; to compile real session diagnostics, tasks, and diffs.</p>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-4 rounded border border-border bg-background/60 p-3 font-mono tabular-nums">
            <div>
              <div className="text-muted-foreground text-[11px]">Scope</div>
              <div className="text-foreground">{report.scopeType} · {report.deviceId}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-[11px]">Checks Passed</div>
              <div className="text-emerald-400">
                {report.validationResults.passedCount}/{report.validationResults.totalChecks}
              </div>
            </div>
            <div>
              <div className="text-muted-foreground text-[11px]">State Deltas</div>
              <div className="text-foreground">{report.evidenceDiffs.length} diff(s)</div>
            </div>
            <div>
              <div className="text-muted-foreground text-[11px]">Timeline Evidence</div>
              <div className="text-foreground">{report.recordedEvidenceCount} events</div>
            </div>
          </div>

          <div className="rounded border border-border bg-background/60 p-4 space-y-3">
            <div className="font-mono text-emerald-300">{report.validationResults.finalOutcome}</div>

            <div className="space-y-1">
              <div className="font-medium text-foreground">Tasks &amp; Checks</div>
              <ul className="space-y-1 font-mono text-[11px]">
                {report.tasksAttempted.map((t) => (
                  <li key={t.id} className="text-slate-300">
                    [{t.status.toUpperCase()}] {t.title}
                    {t.feedback ? ` — ${t.feedback}` : ''}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-1">
              <div className="font-medium text-foreground">
                Verified State Differences ({report.evidenceDiffs.length})
              </div>
              {report.evidenceDiffs.length === 0 ? (
                <div className="text-muted-foreground font-mono text-[11px]">
                  No net differences recorded against initial baseline.
                </div>
              ) : (
                <ul className="space-y-0.5 font-mono text-[11px] text-slate-300">
                  {report.evidenceDiffs.slice(0, 12).map((d, i) => (
                    <li key={i}>
                      [{d.area}] {d.target}.{d.field}: {d.before} -&gt; {d.after}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
