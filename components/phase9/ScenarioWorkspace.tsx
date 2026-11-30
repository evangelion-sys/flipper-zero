'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  Circle,
  FileText,
  HelpCircle,
  Lock,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
  XCircle,
} from 'lucide-react';
import { sharedScenarioManager } from '@/core/scenarios/ScenarioOrchestrator';
import { KNOWLEDGE_ARTICLES } from '@/core/academy/knowledgeLibrary';
import { MissionModuleControls } from '@/components/academy/MissionModuleControls';
import { IsolatedVirtualOSPanel } from '@/components/phase9/IsolatedVirtualOSPanel';
import { SnapshotManagerPanel } from '@/components/phase9/SnapshotManagerPanel';
import { FaultInjectionPanel } from '@/components/phase9/FaultInjectionPanel';
import { InvestigationTimelinePanel } from '@/components/phase9/InvestigationTimelinePanel';
import { InvestigationReportPanel } from '@/components/phase9/InvestigationReportPanel';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type WorkspaceSubTab = 'tasks' | 'snapshots' | 'faults' | 'timeline' | 'report';

export function ScenarioWorkspace({
  scenarioId,
  onBack,
}: {
  scenarioId: string;
  onBack: () => void;
}) {
  const orch = useMemo(() => sharedScenarioManager.getOrCreate(scenarioId), [scenarioId]);
  const [rev, setRev] = useState(0);

  useSyncExternalStore(
    (cb) =>
      orch.subscribe(() => {
        setRev((r) => r + 1);
        cb();
      }),
    () => rev,
    () => 0,
  );

  const def = orch.getDefinition();
  const runState = orch.getRunState();
  const sessionSnapshots = orch.getSessionSnapshots();
  const lastReport = orch.getLastReport();

  const [selectedTaskId, setSelectedTaskId] = useState<string>(def.tasks[0].id);
  const [subTab, setSubTab] = useState<WorkspaceSubTab>('tasks');
  const [showHint, setShowHint] = useState(false);
  const [kbOpenId, setKbOpenId] = useState<string | null>(null);
  const [validationFeedback, setValidationFeedback] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);

  const activeTask = def.tasks.find((t) => t.id === selectedTaskId) ?? def.tasks[0];
  const activeTaskState = runState.taskStates[activeTask.id];
  const activeModuleSnap = activeTask.moduleId
    ? sessionSnapshots[activeTask.moduleId]
    : undefined;
  const kbArticle = kbOpenId
    ? KNOWLEDGE_ARTICLES.find((a) => a.id === kbOpenId)
    : activeTask.kbArticleId
      ? KNOWLEDGE_ARTICLES.find((a) => a.id === activeTask.kbArticleId)
      : undefined;

  const completedCount = Object.values(runState.taskStates).filter(
    (t) => t.status === 'completed',
  ).length;

  const handleValidate = async () => {
    const res = await orch.validateTask(activeTask.id);
    setValidationFeedback({ passed: res.passed, message: res.feedback });
    if (res.passed) {
      const nextTask = def.tasks.find(
        (t) => t.id !== activeTask.id && orch.getRunState().taskStates[t.id]?.status === 'available',
      );
      if (nextTask) {
        setSelectedTaskId(nextTask.id);
        setShowHint(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Scenario Explorer</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono uppercase text-emerald-400">
            STATE: {runState.status}
          </span>
          <span className="font-mono text-muted-foreground tabular-nums">
            · {completedCount}/{def.tasks.length} tasks · {runState.activeFaultIds.length} active fault(s)
          </span>
        </div>
      </div>

      {/* Scenario Masthead + Controls */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="font-mono text-xs text-emerald-400">
              SCENARIO {def.code} · {def.difficulty.toUpperCase()} · {def.primaryDeviceId}
            </div>
            <h2 className="font-display text-xl font-semibold text-foreground">{def.title}</h2>
            <p className="text-xs text-muted-foreground">{def.summary}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {runState.status === 'not-started' && (
              <Button size="sm" onClick={() => orch.initializeAndStart()}>
                <Play className="h-3.5 w-3.5" />
                <span>Start Scenario</span>
              </Button>
            )}
            {runState.status === 'running' && (
              <Button size="sm" variant="secondary" onClick={() => orch.pause()}>
                <Pause className="h-3.5 w-3.5" />
                <span>Pause</span>
              </Button>
            )}
            {runState.status === 'paused' && (
              <Button size="sm" onClick={() => orch.resume()}>
                <Play className="h-3.5 w-3.5" />
                <span>Resume</span>
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => orch.resetScenario()}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Scenario</span>
            </Button>
          </div>
        </div>

        {/* Workspace Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3 text-xs">
          {(
            [
              { id: 'tasks', label: 'Investigation Bench', Icon: Target },
              {
                id: 'snapshots',
                label: `Snapshots & Replay (${runState.snapshots.length})`,
                Icon: Camera,
              },
              {
                id: 'faults',
                label: `Fault Injection (${runState.activeFaultIds.length})`,
                Icon: ShieldAlert,
              },
              {
                id: 'timeline',
                label: `Timeline (${runState.timeline.length})`,
                Icon: Activity,
              },
              { id: 'report', label: 'Investigation Report', Icon: FileText },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-medium cursor-pointer transition-colors',
                subTab === id
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {subTab === 'tasks' && (
        <div className="space-y-6">
          {/* Task Graph Strip */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {def.tasks.map((task) => {
              const st = runState.taskStates[task.id];
              const isSelected = task.id === activeTask.id;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setSelectedTaskId(task.id);
                    setValidationFeedback(null);
                    setShowHint(false);
                  }}
                  className={cn(
                    'rounded border p-3 text-left text-xs space-y-1.5 cursor-pointer transition-colors',
                    isSelected
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-border bg-card hover:border-slate-700',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase text-muted-foreground">
                      {task.moduleId ?? task.targetKind}
                    </span>
                    {st?.status === 'completed' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : st?.status === 'failed' ? (
                      <XCircle className="h-4 w-4 text-amber-400 shrink-0" />
                    ) : st?.status === 'locked' ? (
                      <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    )}
                  </div>
                  <div className="font-medium text-foreground truncate">{task.title}</div>
                  {task.dependsOn && task.dependsOn.length > 0 && (
                    <div className="font-mono text-[10px] text-muted-foreground truncate">
                      Requires: {task.dependsOn.join(', ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            {/* Active Simulator Module or Isolated Virtual OS */}
            <div className="lg:col-span-8 space-y-4">
              {runState.status === 'not-started' ? (
                <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center space-y-3 text-xs">
                  <p className="text-muted-foreground">
                    Scenario runtime is not active yet. Start the scenario to mount isolated simulation sessions.
                  </p>
                  <Button size="sm" onClick={() => orch.initializeAndStart()}>
                    <Play className="h-3.5 w-3.5" />
                    <span>Initialize &amp; Start Scenario</span>
                  </Button>
                </div>
              ) : activeTask.targetKind === 'virtual-os' ? (
                <IsolatedVirtualOSPanel
                  kernel={orch.getKernel()}
                  onExecuteCommand={(cmd) => orch.executeShellCommand(cmd)}
                  onControlService={(name, act) => orch.controlKernelService(name, act)}
                  onChmodFile={(path, mode, actor) => orch.chmodKernelFile(path, mode, actor)}
                  onConfigureNetwork={(nid, iface, cfg) =>
                    orch.configureKernelNetwork(nid, iface, cfg)
                  }
                  onAddDnsRecord={(nid, rec) => orch.addKernelDnsRecord(nid, rec)}
                  onRemoveFirewallRule={(nid, rid) => orch.removeKernelFirewallRule(nid, rid)}
                  onAddRoute={(nid, rt) => orch.addKernelRoute(nid, rt)}
                  onLoadTopology={(tid) => orch.loadKernelTopology(tid)}
                  onPing={(src, tgt, count) => orch.runKernelPing(src, tgt, count)}
                  onSampleTelemetry={() => setRev((r) => r + 1)}
                />
              ) : activeTask.targetKind === 'knowledge-check' && activeTask.knowledgeQuestion ? (
                <div className="rounded-lg border border-border bg-card p-5 space-y-4 text-xs">
                  <div className="font-mono text-emerald-400">
                    TECHNICAL KNOWLEDGE VERIFICATION
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground">
                    {activeTask.knowledgeQuestion.prompt}
                  </h3>
                  <div className="space-y-2">
                    {activeTask.knowledgeQuestion.options.map((opt) => {
                      const chosen = runState.knowledgeAnswers[activeTask.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => orch.submitKnowledgeAnswer(activeTask.id, opt.id)}
                          className={cn(
                            'w-full rounded border p-3 text-left transition-colors cursor-pointer',
                            chosen
                              ? 'border-emerald-500/60 bg-emerald-500/15 text-foreground'
                              : 'border-border bg-background/60 text-slate-300 hover:border-slate-700',
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {def.id === 'adv-scenario-f-capstone' && (
                    <div className="border-t border-border pt-3 flex items-center justify-between">
                      <span className="text-muted-foreground">
                        Report status: {runState.hasGeneratedReport ? 'Generated' : 'Required before validation'}
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setSubTab('report')}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Open Report Tab</span>
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <MissionModuleControls
                  targetKind="simulation-module"
                  moduleId={activeTask.moduleId}
                  labType={activeTask.labType}
                  moduleState={activeModuleSnap?.moduleState ?? {}}
                  triggerModuleAction={(action, payload) => {
                    if (activeTask.moduleId) {
                      void orch.triggerModuleAction(activeTask.moduleId, action, payload);
                    }
                  }}
                />
              )}
            </div>

            {/* Right: Task Inspector & Knowledge Reference */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-emerald-400 uppercase">{activeTask.title}</span>
                  <span className="font-mono text-[11px] uppercase text-muted-foreground">
                    {activeTaskState?.status ?? 'available'}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">{activeTask.description}</p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    disabled={runState.status === 'not-started' || runState.status === 'paused'}
                    onClick={handleValidate}
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>Validate Task</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1 text-sky-300 hover:underline cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                  </button>
                </div>

                {showHint && (
                  <div className="rounded border border-sky-500/30 bg-sky-500/5 px-2.5 py-2 text-slate-200">
                    {activeTask.hint}
                  </div>
                )}

                {validationFeedback && (
                  <div
                    role="status"
                    className={cn(
                      'rounded border px-3 py-2',
                      validationFeedback.passed
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300',
                    )}
                  >
                    {validationFeedback.message}
                  </div>
                )}
              </div>

              {/* Embedded Knowledge Library Reference */}
              <div className="rounded-lg border border-border bg-card p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-mono text-emerald-400">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Knowledge Reference</span>
                  </div>
                  <div className="flex gap-1">
                    {def.kbArticleIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setKbOpenId(id);
                          orch.markKbArticleViewed(id);
                        }}
                        className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {id.replace('kb-', '')}
                      </button>
                    ))}
                  </div>
                </div>
                {kbArticle ? (
                  <div className="space-y-1.5 border-t border-border pt-2">
                    <div className="font-medium text-foreground">{kbArticle.title}</div>
                    <p className="text-muted-foreground leading-relaxed">{kbArticle.summary}</p>
                    {kbArticle.sections[0] && (
                      <p className="text-slate-300 leading-relaxed">{kbArticle.sections[0].body}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    Select a reference topic above to review domain engineering guidance.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}

      {subTab === 'snapshots' && (
        <SnapshotManagerPanel
          snapshots={runState.snapshots}
          currentActionTrace={orch.getActionTrace()}
          onCaptureSnapshot={async (label) => {
            await orch.captureSnapshot(label, 'checkpoint', true);
          }}
          onRestoreSnapshot={(snap) => orch.restoreSnapshot(snap)}
          onReplayTrace={(actions, onStep) => orch.replayActionTrace(actions, onStep)}
        />
      )}

      {subTab === 'faults' && (
        <FaultInjectionPanel
          activeFaultIds={runState.activeFaultIds}
          allowedFaultIds={def.availableFaultIds}
          availableModuleIds={def.requiredModules.map((m) => m.moduleId)}
          usesVirtualOS={def.usesVirtualOS}
          onInjectFault={(fid) => orch.injectFault(fid)}
          onClearFault={(fid) => orch.clearFault(fid)}
        />
      )}

      {subTab === 'timeline' && (
        <InvestigationTimelinePanel
          events={runState.timeline}
          title={`Scenario ${def.code} Investigation Timeline`}
        />
      )}

      {subTab === 'report' && (
        <InvestigationReportPanel
          report={lastReport}
          onGenerateReport={() => orch.generateReport(true)}
        />
      )}
    </div>
  );
}
