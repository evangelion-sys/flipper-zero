import { z } from 'zod';
import type { InvestigationTimelineEvent } from '@/core/diagnostics/DiagnosticsService';
import type { SnapshotDiffItem } from '@/core/snapshots/SnapshotSchema';
import {
  listArtifactRecords,
  putArtifactRecord,
  STORE_NAMES,
} from '@/core/storage/indexedDbStore';

export const InvestigationReportSchema = z.object({
  id: z.string(),
  scopeType: z.enum(['scenario', 'sandbox']),
  scopeId: z.string(),
  title: z.string(),
  deviceId: z.string(),
  generatedAtIso: z.string(),
  overview: z.string(),
  initialConditions: z.array(z.string()),
  tasksAttempted: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.enum(['completed', 'failed', 'pending', 'skipped']),
      feedback: z.string().optional(),
    }),
  ),
  discoveredIssues: z.array(z.string()),
  correctiveActions: z.array(z.string()),
  validationResults: z.object({
    passedCount: z.number().int().min(0),
    failedCount: z.number().int().min(0),
    totalChecks: z.number().int().min(0),
    finalOutcome: z.string(),
  }),
  evidenceDiffs: z.array(
    z.object({
      area: z.string(),
      target: z.string(),
      field: z.string(),
      before: z.string(),
      after: z.string(),
    }),
  ),
  recordedEvidenceCount: z.number().int().min(0),
  recentEvidence: z.array(z.string()),
});

export type InvestigationReport = z.infer<typeof InvestigationReportSchema>;

export interface BuildReportInput {
  scopeType: 'scenario' | 'sandbox';
  scopeId: string;
  title: string;
  deviceId: string;
  overview: string;
  initialConditions: string[];
  tasksAttempted: InvestigationReport['tasksAttempted'];
  discoveredIssues: string[];
  correctiveActions: string[];
  finalOutcome: string;
  timelineEvents: InvestigationTimelineEvent[];
  diffs: SnapshotDiffItem[];
}

export class InvestigationReportGenerator {
  public generate(input: BuildReportInput): InvestigationReport {
    const passedCount = input.tasksAttempted.filter((t) => t.status === 'completed').length;
    const failedCount = input.tasksAttempted.filter((t) => t.status === 'failed').length;

    const recentEvidence = input.timelineEvents
      .slice(0, 25)
      .reverse()
      .map(
        (e) =>
          `[${new Date(e.timestampMs).toISOString()}] (${e.severity.toUpperCase()} / ${e.category}) ${e.description}`,
      );

    const report: InvestigationReport = {
      id: `report-${input.scopeId}-${Date.now().toString(36)}`,
      scopeType: input.scopeType,
      scopeId: input.scopeId,
      title: input.title,
      deviceId: input.deviceId,
      generatedAtIso: new Date().toISOString(),
      overview: input.overview,
      initialConditions: [...input.initialConditions],
      tasksAttempted: [...input.tasksAttempted],
      discoveredIssues: [...input.discoveredIssues],
      correctiveActions: [...input.correctiveActions],
      validationResults: {
        passedCount,
        failedCount,
        totalChecks: input.tasksAttempted.length,
        finalOutcome: input.finalOutcome,
      },
      evidenceDiffs: input.diffs.map((d) => ({ ...d })),
      recordedEvidenceCount: input.timelineEvents.length,
      recentEvidence,
    };

    return InvestigationReportSchema.parse(report);
  }

  public toMarkdown(report: InvestigationReport): string {
    const lines: string[] = [
      `# FLIPPER LAB Investigation Report — ${report.title}`,
      '',
      `- **Report ID**: \`${report.id}\``,
      `- **Scope**: ${report.scopeType} (\`${report.scopeId}\`)`,
      `- **Target Device**: \`${report.deviceId}\``,
      `- **Generated**: ${report.generatedAtIso}`,
      `- **Final Outcome**: ${report.validationResults.finalOutcome}`,
      '',
      '## 1. Overview',
      report.overview,
      '',
      '## 2. Initial Simulation Conditions',
      ...report.initialConditions.map((c) => `- ${c}`),
      '',
      '## 3. Tasks Attempted & Validation Results',
      `Passed ${report.validationResults.passedCount}/${report.validationResults.totalChecks} checks (${report.validationResults.failedCount} failures).`,
      '',
      ...report.tasksAttempted.map(
        (t) => `- [${t.status === 'completed' ? 'x' : ' '}] **${t.title}** (${t.status})${t.feedback ? ` — ${t.feedback}` : ''}`,
      ),
      '',
      '## 4. Discovered Issues / Active Faults',
      ...(report.discoveredIssues.length > 0
        ? report.discoveredIssues.map((i) => `- ${i}`)
        : ['- None recorded']),
      '',
      '## 5. Corrective Actions & State Changes',
      ...(report.correctiveActions.length > 0
        ? report.correctiveActions.map((a) => `- ${a}`)
        : ['- No corrective actions recorded']),
      '',
      '## 6. Verified State Differences (Initial vs Current)',
      ...(report.evidenceDiffs.length > 0
        ? report.evidenceDiffs.map(
            (d) => `- \`[${d.area}] ${d.target}.${d.field}\`: \`${d.before}\` -> \`${d.after}\``,
          )
        : ['- No net state deltas detected between baseline and current snapshot.']),
      '',
      `## 7. Recorded Timeline Evidence (${report.recordedEvidenceCount} total events)`,
      ...(report.recentEvidence.length > 0
        ? report.recentEvidence.map((ev) => `- ${ev}`)
        : ['- No timeline events recorded.']),
      '',
      '---',
      '_Generated locally from verified FLIPPER LAB simulation state. Browser-isolated synthetic telemetry only._',
    ];
    return lines.join('\n');
  }

  public async persistReport(report: InvestigationReport): Promise<{ ok: boolean; backend: string }> {
    const res = await putArtifactRecord(STORE_NAMES.reports, InvestigationReportSchema, report, 30);
    return { ok: res.ok, backend: res.backend };
  }

  public async listPersistedReports(): Promise<InvestigationReport[]> {
    const items = await listArtifactRecords(STORE_NAMES.reports, InvestigationReportSchema);
    return items.sort((a, b) => b.generatedAtIso.localeCompare(a.generatedAtIso));
  }
}

export const sharedReportGenerator = new InvestigationReportGenerator();
