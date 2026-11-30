import type { SimulationEngine } from '@/core/simulation/core/SimulationEngine';
import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import type { SimulationSessionSnapshot } from '@/core/simulation/types';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';
import type { VirtualServiceName } from '@/core/virtual-os/core/types';
import type { SampleTopologyId } from '@/core/virtual-os/networking/NetworkTypes';
import { sharedFaultInjector } from '@/core/faults/FaultInjector';
import type { FaultExecutionContext } from '@/core/faults/types';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import type {
  PlatformSnapshot,
  RecordedAction,
  SnapshotDiffItem,
} from '@/core/snapshots/SnapshotSchema';
import { sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import {
  sharedReportGenerator,
  type InvestigationReport,
} from '@/core/diagnostics/InvestigationReportGenerator';
import {
  VALID_SCENARIO_TRANSITIONS,
  type AdvancedScenarioDefinition,
  type ScenarioExecutionContext,
  type ScenarioLifecycleStatus,
  type ScenarioRunState,
  type ScenarioTaskRuntimeState,
} from '@/core/scenarios/ScenarioTypes';
import { MULTI_SYSTEM_SCENARIOS } from '@/core/scenarios/MultiSystemScenarios';

export class ScenarioTransitionError extends Error {
  constructor(
    public readonly from: ScenarioLifecycleStatus,
    public readonly to: ScenarioLifecycleStatus,
    message?: string,
  ) {
    super(message ?? `Invalid scenario state transition: '${from}' -> '${to}'.`);
    this.name = 'ScenarioTransitionError';
  }
}

export class ScenarioOrchestrator {
  private readonly engine: SimulationEngine;
  private readonly definition: AdvancedScenarioDefinition;
  private readonly kernel: VirtualOSKernel;
  private readonly sessionsByModuleId = new Map<string, SimulationSession>();
  private readonly listeners = new Set<() => void>();

  private status: ScenarioLifecycleStatus = 'not-started';
  private errorMessage: string | null = null;
  private startedAtMs: number | null = null;
  private completedAtMs: number | null = null;
  private taskStates: Record<string, ScenarioTaskRuntimeState> = {};
  private snapshots: PlatformSnapshot[] = [];
  private actionTrace: RecordedAction[] = [];
  private actionSeq = 0;
  private kbArticlesViewed: string[] = [];
  private knowledgeAnswers: Record<string, string> = {};
  private hasGeneratedReport = false;
  private lastReport: InvestigationReport | null = null;
  private initLock = false;
  private disposed = false;

  constructor(
    definition: AdvancedScenarioDefinition,
    options?: { engine?: SimulationEngine },
  ) {
    this.definition = definition;
    this.engine = options?.engine ?? getSharedSimulationEngine();
    // Isolated VirtualOSKernel per scenario (no vfsBridge so normal user session stays untouched)
    this.kernel = new VirtualOSKernel();
    this.initializeEmptyTaskStates();
  }

  private initializeEmptyTaskStates(): void {
    const next: Record<string, ScenarioTaskRuntimeState> = {};
    for (const task of this.definition.tasks) {
      const hasDeps = Boolean(task.dependsOn && task.dependsOn.length > 0);
      next[task.id] = {
        taskId: task.id,
        status: hasDeps ? 'locked' : 'available',
        attempts: 0,
        lastFeedback: null,
        completedAtMs: null,
      };
    }
    this.taskStates = next;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.syncDiagnosticsSummary();
    for (const fn of this.listeners) {
      fn();
    }
  }

  private syncDiagnosticsSummary(): void {
    if (this.disposed) return;
    const completedTasks = Object.values(this.taskStates).filter(
      (t) => t.status === 'completed',
    ).length;
    sharedDiagnosticsService.setActiveScenarioSummary({
      scenarioId: this.definition.id,
      title: this.definition.title,
      status: this.status,
      completedTasks,
      totalTasks: this.definition.tasks.length,
    });
  }

  private transitionTo(next: ScenarioLifecycleStatus): void {
    const allowed = VALID_SCENARIO_TRANSITIONS[this.status];
    if (!allowed.includes(next)) {
      throw new ScenarioTransitionError(this.status, next);
    }
    const prev = this.status;
    this.status = next;
    this.engine.publish('scenario:transitioned', {
      scenarioId: this.definition.id,
      fromStatus: prev,
      toStatus: next,
    });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'scenario-transition',
      severity: next === 'failed' ? 'error' : 'info',
      description: `Scenario transitioned ${prev} -> ${next}`,
      payloadSummary: { from: prev, to: next },
    });
  }

  private recordAction(
    targetType: RecordedAction['targetType'],
    targetId: string,
    action: string,
    payload?: Record<string, unknown>,
  ): void {
    this.actionSeq += 1;
    this.actionTrace = [
      ...this.actionTrace,
      {
        sequence: this.actionSeq,
        timestampMs: Date.now(),
        targetType,
        targetId,
        action,
        payload,
      },
    ].slice(-400);
  }

  private buildExecutionContext(): ScenarioExecutionContext {
    return {
      scenarioId: this.definition.id,
      sessionsByModuleId: this.sessionsByModuleId,
      kernel: this.kernel,
      knowledgeAnswers: { ...this.knowledgeAnswers },
      kbArticlesViewed: [...this.kbArticlesViewed],
      activeFaultIds: this.getActiveFaultIds(),
      hasGeneratedReport: this.hasGeneratedReport,
    };
  }

  private buildFaultContext(): FaultExecutionContext {
    return {
      scopeId: this.definition.id,
      sessionsByModuleId: this.sessionsByModuleId,
      kernel: this.kernel,
    };
  }

  public getDefinition(): AdvancedScenarioDefinition {
    return this.definition;
  }

  public getKernel(): VirtualOSKernel {
    return this.kernel;
  }

  public getStatus(): ScenarioLifecycleStatus {
    return this.status;
  }

  public getSessionSnapshots(): Record<string, SimulationSessionSnapshot> {
    const out: Record<string, SimulationSessionSnapshot> = {};
    for (const [modId, session] of this.sessionsByModuleId.entries()) {
      out[modId] = session.getSnapshot();
    }
    return out;
  }

  public getActiveFaultIds(): string[] {
    if (this.status === 'not-started' || this.disposed) return [];
    return sharedFaultInjector.detectActiveFaultIds(this.buildFaultContext());
  }

  public getLastReport(): InvestigationReport | null {
    return this.lastReport;
  }

  public getActionTrace(): RecordedAction[] {
    return [...this.actionTrace];
  }

  public getRunState(): ScenarioRunState {
    return {
      scenarioId: this.definition.id,
      status: this.status,
      errorMessage: this.errorMessage,
      startedAtMs: this.startedAtMs,
      completedAtMs: this.completedAtMs,
      taskStates: structuredClone(this.taskStates),
      activeFaultIds: this.getActiveFaultIds(),
      snapshots: [...this.snapshots],
      timeline: sharedDiagnosticsService.listTimelineEvents({ scopeId: this.definition.id }),
      kbArticlesViewed: [...this.kbArticlesViewed],
      knowledgeAnswers: { ...this.knowledgeAnswers },
      hasGeneratedReport: this.hasGeneratedReport,
    };
  }

  public async initializeAndStart(): Promise<void> {
    if (this.disposed) {
      throw new Error(`ScenarioOrchestrator for '${this.definition.id}' has been disposed.`);
    }
    if (this.initLock) {
      throw new ScenarioTransitionError(
        this.status,
        'initializing',
        `Duplicate scenario initialization blocked for '${this.definition.id}'.`,
      );
    }
    if (this.status !== 'not-started') {
      throw new ScenarioTransitionError(
        this.status,
        'initializing',
        `Scenario '${this.definition.id}' is already in '${this.status}' state. Reset before re-initializing.`,
      );
    }

    this.initLock = true;
    this.errorMessage = null;
    try {
      this.transitionTo('initializing');
      await this.setupIsolatedEnvironment();
      this.transitionTo('ready');
      this.startedAtMs = Date.now();
      this.transitionTo('running');
      this.notify();
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : String(err);
      if (this.getStatus() === 'initializing') {
        this.transitionTo('failed');
      }
      await this.disposeOwnedSessions();
      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'simulation-error',
        severity: 'error',
        description: `Scenario initialization failed: ${this.errorMessage}`,
      });
      this.notify();
      throw err;
    } finally {
      this.initLock = false;
    }
  }

  private async setupIsolatedEnvironment(): Promise<void> {
    await this.disposeOwnedSessions();
    this.kernel.resetAll();
    this.actionTrace = [];
    this.actionSeq = 0;
    this.kbArticlesViewed = [];
    this.knowledgeAnswers = {};
    this.hasGeneratedReport = false;
    this.lastReport = null;
    this.completedAtMs = null;
    this.initializeEmptyTaskStates();

    for (const req of this.definition.requiredModules) {
      const compat = this.engine.checkCompatibility(req.deviceId, req.moduleId);
      if (!compat.compatible) {
        throw new Error(compat.reason ?? `Module ${req.moduleId} is incompatible with ${req.deviceId}.`);
      }
      const uniqueId = `scn-${this.definition.code.toLowerCase()}-${req.moduleId}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;
      const snap = await this.engine.createSession({
        deviceId: req.deviceId,
        moduleId: req.moduleId,
        seed: req.seed ?? 9001,
        sessionId: uniqueId,
      });
      await this.engine.startSession(snap.sessionId);
      const session = this.engine.getSession(snap.sessionId);
      this.sessionsByModuleId.set(req.moduleId, session);

      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'module-init',
        severity: 'info',
        moduleId: req.moduleId,
        sessionId: snap.sessionId,
        description: `Initialized isolated session for ${req.moduleId} on ${req.deviceId}`,
      });
    }

    await this.definition.setupFixtures(this.buildExecutionContext());

    for (const faultId of this.definition.initialFaultIds) {
      const res = await sharedFaultInjector.injectFault(
        faultId,
        this.buildFaultContext(),
        this.engine,
      );
      if (res.ok) {
        this.recordAction('fault', faultId, 'inject');
        sharedDiagnosticsService.recordEvent({
          scopeId: this.definition.id,
          category: 'fault-injected',
          severity: 'warn',
          description: res.summary,
          payloadSummary: { faultId },
        });
      }
    }

    const initialSnap = sharedSnapshotManager.captureSnapshot({
      label: `Initial Baseline — Scenario ${this.definition.code}`,
      kind: 'initial',
      scope: 'scenario',
      scopeId: this.definition.id,
      deviceId: this.definition.primaryDeviceId,
      sessions: Array.from(this.sessionsByModuleId.values()),
      kernel: this.definition.usesVirtualOS ? this.kernel : null,
      activeFaultIds: this.getActiveFaultIds(),
      actionTrace: [...this.actionTrace],
      scenarioMeta: {
        status: 'ready',
        completedTaskIds: [],
        failedTaskIds: [],
      },
    });
    this.snapshots = [initialSnap];
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'snapshot-created',
      severity: 'info',
      description: initialSnap.label,
      payloadSummary: { snapshotId: initialSnap.id, label: initialSnap.label },
    });
  }

  public async pause(): Promise<void> {
    this.transitionTo('paused');
    for (const s of this.sessionsByModuleId.values()) {
      if (s.getSnapshot().lifecycleState === 'running') {
        await this.engine.pauseSession(s.sessionId);
      }
    }
    this.notify();
  }

  public async resume(): Promise<void> {
    this.transitionTo('running');
    for (const s of this.sessionsByModuleId.values()) {
      if (s.getSnapshot().lifecycleState === 'paused') {
        await this.engine.resumeSession(s.sessionId);
      }
    }
    this.notify();
  }

  public async resetScenario(): Promise<void> {
    if (this.status === 'not-started') {
      await this.initializeAndStart();
      return;
    }
    if (this.status === 'initializing' || this.status === 'resetting') {
      throw new ScenarioTransitionError(this.status, 'resetting');
    }

    this.transitionTo('resetting');
    try {
      await this.setupIsolatedEnvironment();
      this.transitionTo('ready');
      this.startedAtMs = Date.now();
      this.transitionTo('running');
      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'recovery-operation',
        severity: 'info',
        description: `Reset Scenario ${this.definition.code} back to clean initial fixtures`,
      });
      this.notify();
    } catch (err) {
      this.errorMessage = err instanceof Error ? err.message : String(err);
      this.transitionTo('failed');
      this.notify();
      throw err;
    }
  }

  private assertMutable(): void {
    if (this.disposed) {
      throw new Error('Scenario has been disposed.');
    }
    if (this.status !== 'running' && this.status !== 'failed') {
      throw new Error(`Scenario '${this.definition.id}' is currently '${this.status}'. Resume or start it before performing actions.`);
    }
  }

  public async triggerModuleAction(
    moduleId: string,
    action: string,
    payload?: Record<string, unknown>,
  ): Promise<SimulationSessionSnapshot> {
    this.assertMutable();
    const session = this.sessionsByModuleId.get(moduleId);
    if (!session) {
      throw new Error(`Module '${moduleId}' is not active in scenario '${this.definition.id}'.`);
    }
    const snap = await this.engine.triggerSessionAction(session.sessionId, action, payload);
    this.recordAction('module', moduleId, action, payload);
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId,
      sessionId: session.sessionId,
      description: `Module action '${action}' executed on ${moduleId}`,
      payloadSummary: payload,
    });
    this.notify();
    return snap;
  }

  public executeShellCommand(rawCommand: string): { command: string; output: string; exitCode: number } {
    this.assertMutable();
    const entry = this.kernel.executeShellCommand(rawCommand);
    this.recordAction('kernel-command', 'terminal', 'execute', { rawCommand });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: entry.exitCode === 0 ? 'info' : 'warn',
      moduleId: 'virtual-os',
      description: `Shell: ${entry.command || rawCommand} (exit ${entry.exitCode})`,
    });
    this.notify();
    return { command: entry.command, output: entry.output, exitCode: entry.exitCode };
  }

  public controlKernelService(name: VirtualServiceName, action: 'start' | 'stop' | 'restart'): void {
    this.assertMutable();
    const res = this.kernel.controlService(name, action);
    this.recordAction('kernel-service', name, action);
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: res.ok ? 'info' : 'warn',
      moduleId: 'virtual-os',
      description: `Service ${name}: ${action} (${res.service?.status ?? 'unchanged'})`,
    });
    this.notify();
  }

  public chmodKernelFile(path: string, modeOctal: number, actor: 'user' | 'root' = 'root'): boolean {
    this.assertMutable();
    const res = this.kernel.fs.setEntryPermissions(path, modeOctal, actor);
    this.kernel.notifyFileChange(path, 'chmod');
    this.recordAction('kernel-fs', path, 'chmod', { modeOctal, actor });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: res.ok ? 'info' : 'warn',
      moduleId: 'virtual-os',
      description: `chmod 0o${modeOctal.toString(8)} ${path} (${actor})`,
    });
    this.notify();
    return res.ok;
  }

  public configureKernelNetwork(
    nodeId: string,
    ifaceName: string,
    cfg: { ipCidr?: string; gateway?: string; up?: boolean },
  ): void {
    this.assertMutable();
    this.kernel.network.configureInterface(nodeId, ifaceName, cfg);
    this.recordAction('kernel-network', `${nodeId}:${ifaceName}`, 'configure-interface', cfg);
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId: 'virtual-os',
      description: `Network interface ${nodeId}:${ifaceName} configured (${cfg.ipCidr ?? 'update'})`,
      payloadSummary: cfg,
    });
    this.notify();
  }

  public addKernelDnsRecord(
    nodeId: string,
    record: { hostname: string; type: 'A' | 'AAAA'; value: string; ttlSec?: number },
  ): void {
    this.assertMutable();
    this.kernel.network.addDnsRecord(nodeId, {
      hostname: record.hostname,
      type: record.type,
      value: record.value,
      ttlSec: record.ttlSec ?? 300,
    });
    this.recordAction('kernel-network', nodeId, 'add-dns-record', record);
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId: 'virtual-os',
      description: `Added DNS ${record.type} ${record.hostname} -> ${record.value}`,
    });
    this.notify();
  }

  public removeKernelFirewallRule(nodeId: string, ruleId: string): void {
    this.assertMutable();
    this.kernel.network.removeFirewallRule(nodeId, ruleId);
    this.recordAction('kernel-network', nodeId, 'remove-firewall-rule', { ruleId });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId: 'virtual-os',
      description: `Removed firewall rule ${ruleId} on ${nodeId}`,
    });
    this.notify();
  }

  public toggleKernelFirewallRule(nodeId: string, ruleId: string): void {
    this.assertMutable();
    this.kernel.network.toggleFirewallRule(nodeId, ruleId);
    this.recordAction('kernel-network', nodeId, 'toggle-firewall-rule', { ruleId });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId: 'virtual-os',
      description: `Toggled firewall rule ${ruleId} on ${nodeId}`,
    });
    this.notify();
  }

  public addKernelRoute(
    nodeId: string,
    route: { destinationCidr: string; nextHop: string; interfaceName: string; metric?: number },
  ): void {
    this.assertMutable();
    this.kernel.network.addRoute(nodeId, {
      destinationCidr: route.destinationCidr,
      nextHop: route.nextHop,
      interfaceName: route.interfaceName,
      metric: route.metric ?? 100,
    });
    this.recordAction('kernel-network', nodeId, 'add-route', route);
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId: 'virtual-os',
      description: `Added route ${route.destinationCidr} via ${route.nextHop}`,
    });
    this.notify();
  }

  public loadKernelTopology(topologyId: SampleTopologyId): void {
    this.assertMutable();
    this.kernel.loadTopology(topologyId);
    this.recordAction('kernel-network', 'topology', 'load-topology', { topologyId });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: 'info',
      moduleId: 'virtual-os',
      description: `Loaded virtual network topology '${topologyId}'`,
    });
    this.notify();
  }

  public runKernelPing(sourceNodeId: string, target: string, count = 3) {
    this.assertMutable();
    const res = this.kernel.network.ping(sourceNodeId, target, count);
    this.recordAction('kernel-network', sourceNodeId, 'ping', { target, count });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'state-change',
      severity: res.ok ? 'info' : 'warn',
      moduleId: 'virtual-os',
      description: `Ping ${target}: ${res.received}/${res.transmitted} received (${res.lossPercent}% loss)${res.reason ? ` — ${res.reason}` : ''}`,
    });
    this.notify();
    return res;
  }

  public async injectFault(faultId: string): Promise<{ ok: boolean; summary: string }> {
    this.assertMutable();
    const res = await sharedFaultInjector.injectFault(
      faultId,
      this.buildFaultContext(),
      this.engine,
    );
    if (res.ok) {
      this.recordAction('fault', faultId, 'inject');
      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'fault-injected',
        severity: 'warn',
        description: res.summary,
        payloadSummary: { faultId },
      });
      this.notify();
    }
    return res;
  }

  public async clearFault(faultId: string): Promise<{ ok: boolean; summary: string }> {
    this.assertMutable();
    const res = await sharedFaultInjector.clearFault(
      faultId,
      this.buildFaultContext(),
      this.engine,
    );
    if (res.ok) {
      this.recordAction('fault', faultId, 'clear');
      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'fault-cleared',
        severity: 'info',
        description: res.summary,
        payloadSummary: { faultId },
      });
      this.notify();
    }
    return res;
  }

  public markKbArticleViewed(articleId: string): void {
    if (!this.kbArticlesViewed.includes(articleId)) {
      this.kbArticlesViewed = [...this.kbArticlesViewed, articleId];
      this.notify();
    }
  }

  public submitKnowledgeAnswer(taskId: string, optionId: string): void {
    this.knowledgeAnswers = { ...this.knowledgeAnswers, [taskId]: optionId };
    this.notify();
  }

  public async validateTask(taskId: string): Promise<{
    passed: boolean;
    feedback: string;
    locked?: boolean;
  }> {
    this.assertMutable();
    const task = this.definition.tasks.find((t) => t.id === taskId);
    if (!task) {
      return { passed: false, feedback: `Task '${taskId}' does not exist in scenario.` };
    }

    const currentRuntime = this.taskStates[taskId];
    if (currentRuntime?.status === 'locked') {
      const missingDeps = (task.dependsOn ?? []).filter(
        (dep) => this.taskStates[dep]?.status !== 'completed',
      );
      if (missingDeps.length > 0) {
        return {
          passed: false,
          locked: true,
          feedback: `Task is locked until prerequisite step(s) pass: ${missingDeps.join(', ')}.`,
        };
      }
    }

    const ctx = this.buildExecutionContext();
    const attempts = (currentRuntime?.attempts ?? 0) + 1;

    // Evaluate explicit failure conditions first
    if (task.failureConditions) {
      for (const cond of task.failureConditions) {
        if (cond.check(ctx)) {
          this.taskStates[taskId] = {
            taskId,
            status: 'failed',
            attempts,
            lastFeedback: cond.message,
            completedAtMs: null,
          };
          this.engine.publish('scenario:task-validated', {
            scenarioId: this.definition.id,
            taskId,
            passed: false,
            summary: cond.message,
          });
          sharedDiagnosticsService.recordEvent({
            scopeId: this.definition.id,
            category: 'validation-failure',
            severity: 'warn',
            moduleId: task.moduleId ?? 'virtual-os',
            description: `${task.title}: ${cond.message}`,
          });
          this.notify();
          return { passed: false, feedback: cond.message };
        }
      }
    }

    const result = task.validate(ctx);
    if (result.passed) {
      this.taskStates[taskId] = {
        taskId,
        status: 'completed',
        attempts,
        lastFeedback: result.feedback,
        completedAtMs: Date.now(),
      };

      // Unlock tasks whose dependencies are now satisfied
      for (const candidate of this.definition.tasks) {
        const st = this.taskStates[candidate.id];
        if (st?.status === 'locked') {
          const allDepsDone = (candidate.dependsOn ?? []).every(
            (dep) => this.taskStates[dep]?.status === 'completed',
          );
          if (allDepsDone) {
            this.taskStates[candidate.id] = {
              ...st,
              status: 'available',
            };
          }
        }
      }

      this.engine.publish('scenario:task-validated', {
        scenarioId: this.definition.id,
        taskId,
        passed: true,
        summary: result.feedback,
      });
      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'task-completed',
        severity: 'info',
        moduleId: task.moduleId ?? 'virtual-os',
        description: `Validated ${task.title}: ${result.feedback}`,
      });

      await this.captureSnapshot(`Checkpoint: ${task.title}`, 'checkpoint', false);

      const allDone = this.definition.tasks.every(
        (t) => this.taskStates[t.id]?.status === 'completed',
      );
      if (allDone && this.status === 'running') {
        this.completedAtMs = Date.now();
        this.transitionTo('completed');
      }
      this.notify();
      return { passed: true, feedback: result.feedback };
    }

    this.taskStates[taskId] = {
      taskId,
      status: 'failed',
      attempts,
      lastFeedback: result.feedback,
      completedAtMs: null,
    };
    this.engine.publish('scenario:task-validated', {
      scenarioId: this.definition.id,
      taskId,
      passed: false,
      summary: result.feedback,
    });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'validation-failure',
      severity: 'warn',
      moduleId: task.moduleId ?? 'virtual-os',
      description: `${task.title}: ${result.feedback}`,
    });
    this.notify();
    return { passed: false, feedback: result.feedback };
  }

  public async captureSnapshot(
    label: string,
    kind: PlatformSnapshot['kind'] = 'checkpoint',
    persistToDb = true,
  ): Promise<PlatformSnapshot> {
    const completedTaskIds = Object.values(this.taskStates)
      .filter((t) => t.status === 'completed')
      .map((t) => t.taskId);
    const failedTaskIds = Object.values(this.taskStates)
      .filter((t) => t.status === 'failed')
      .map((t) => t.taskId);

    const snap = sharedSnapshotManager.captureSnapshot({
      label,
      kind,
      scope: 'scenario',
      scopeId: this.definition.id,
      deviceId: this.definition.primaryDeviceId,
      sessions: Array.from(this.sessionsByModuleId.values()),
      kernel: this.definition.usesVirtualOS ? this.kernel : null,
      activeFaultIds: this.getActiveFaultIds(),
      actionTrace: [...this.actionTrace],
      scenarioMeta: {
        status: this.status,
        completedTaskIds,
        failedTaskIds,
      },
    });

    this.snapshots = [snap, ...this.snapshots].slice(0, 30);
    if (persistToDb) {
      await sharedSnapshotManager.persistSnapshot(snap);
    }

    this.engine.publish('snapshot:saved', {
      snapshotId: snap.id,
      scope: 'scenario',
      scopeId: this.definition.id,
      kind: snap.kind,
      label: snap.label,
    });
    sharedDiagnosticsService.recordEvent({
      scopeId: this.definition.id,
      category: 'snapshot-created',
      severity: 'info',
      description: `Saved snapshot "${snap.label}"`,
      payloadSummary: { snapshotId: snap.id, label: snap.label },
    });
    this.notify();
    return snap;
  }

  private async executeRecordedAction(action: RecordedAction): Promise<void> {
    const payload = action.payload ?? {};
    if (action.targetType === 'module') {
      const s = this.sessionsByModuleId.get(action.targetId);
      if (s) {
        await this.engine.triggerSessionAction(s.sessionId, action.action, payload);
      }
      return;
    }
    if (action.targetType === 'fault') {
      if (action.action === 'inject') {
        await sharedFaultInjector.injectFault(action.targetId, this.buildFaultContext(), this.engine);
      } else if (action.action === 'clear') {
        await sharedFaultInjector.clearFault(action.targetId, this.buildFaultContext(), this.engine);
      }
      return;
    }
    if (action.targetType === 'kernel-command') {
      if (typeof payload.rawCommand === 'string') {
        this.kernel.executeShellCommand(payload.rawCommand);
      }
      return;
    }
    if (action.targetType === 'kernel-service') {
      if (
        action.action === 'start' ||
        action.action === 'stop' ||
        action.action === 'restart'
      ) {
        this.kernel.controlService(action.targetId as VirtualServiceName, action.action);
      }
      return;
    }
    if (action.targetType === 'kernel-fs' && action.action === 'chmod') {
      if (typeof payload.modeOctal === 'number') {
        this.kernel.fs.setEntryPermissions(
          action.targetId,
          payload.modeOctal,
          (payload.actor as 'user' | 'root') ?? 'root',
        );
      }
      return;
    }
    if (action.targetType === 'kernel-network') {
      if (action.action === 'configure-interface') {
        const [nodeId, iface] = action.targetId.split(':');
        if (nodeId && iface) {
          this.kernel.network.configureInterface(nodeId, iface, payload as {
            ipCidr?: string;
            gateway?: string;
            up?: boolean;
          });
        }
      } else if (action.action === 'add-dns-record') {
        this.kernel.network.addDnsRecord(action.targetId, {
          hostname: String(payload.hostname ?? ''),
          type: (payload.type as 'A' | 'AAAA') ?? 'A',
          value: String(payload.value ?? ''),
          ttlSec: Number(payload.ttlSec ?? 300),
        });
      } else if (action.action === 'remove-firewall-rule' && typeof payload.ruleId === 'string') {
        this.kernel.network.removeFirewallRule(action.targetId, payload.ruleId);
      } else if (action.action === 'toggle-firewall-rule' && typeof payload.ruleId === 'string') {
        this.kernel.network.toggleFirewallRule(action.targetId, payload.ruleId);
      } else if (action.action === 'add-route') {
        this.kernel.network.addRoute(action.targetId, {
          destinationCidr: String(payload.destinationCidr ?? ''),
          nextHop: String(payload.nextHop ?? ''),
          interfaceName: String(payload.interfaceName ?? 'eth0'),
          metric: Number(payload.metric ?? 100),
        });
      } else if (action.action === 'load-topology' && typeof payload.topologyId === 'string') {
        this.kernel.loadTopology(payload.topologyId as SampleTopologyId);
      } else if (action.action === 'ping' && typeof payload.target === 'string') {
        this.kernel.network.ping(action.targetId, payload.target, Number(payload.count ?? 3));
      }
    }
  }

  public async restoreSnapshot(snapshot: PlatformSnapshot): Promise<{
    ok: boolean;
    replayedActions: number;
    error?: string;
  }> {
    const res = await sharedSnapshotManager.restoreSnapshot(snapshot, {
      sessionsByModuleId: this.sessionsByModuleId,
      kernel: this.definition.usesVirtualOS ? this.kernel : null,
      replayExecutor: (act) => this.executeRecordedAction(act),
      engine: this.engine,
    });
    if (res.ok) {
      this.actionTrace = [...snapshot.actionTrace];
      this.actionSeq = snapshot.actionTrace.length;
      if (snapshot.scenarioMeta) {
        const completedSet = new Set(snapshot.scenarioMeta.completedTaskIds);
        const failedSet = new Set(snapshot.scenarioMeta.failedTaskIds);
        for (const task of this.definition.tasks) {
          const allDepsDone = (task.dependsOn ?? []).every((d) => completedSet.has(d));
          this.taskStates[task.id] = {
            taskId: task.id,
            status: completedSet.has(task.id)
              ? 'completed'
              : failedSet.has(task.id)
                ? 'failed'
                : allDepsDone
                  ? 'available'
                  : 'locked',
            attempts: this.taskStates[task.id]?.attempts ?? 0,
            lastFeedback: completedSet.has(task.id) ? 'Restored from snapshot.' : null,
            completedAtMs: completedSet.has(task.id) ? Date.now() : null,
          };
        }
      }
      if (this.status === 'completed' || this.status === 'failed') {
        this.transitionTo('resetting');
        this.transitionTo('ready');
        this.transitionTo('running');
      }
      sharedDiagnosticsService.recordEvent({
        scopeId: this.definition.id,
        category: 'snapshot-restored',
        severity: 'info',
        description: `Restored snapshot "${snapshot.label}" (${res.replayedActions} module actions replayed)`,
        payloadSummary: { snapshotId: snapshot.id, label: snapshot.label },
      });
      this.notify();
    }
    return res;
  }

  public async replayActionTrace(
    actions: RecordedAction[],
    onStep?: (index: number, action: RecordedAction) => void,
    stepDelayMs = 0,
  ): Promise<number> {
    // Reset cleanly back to bare fixture baseline (pre-actions) before stepping deterministically
    for (const s of this.sessionsByModuleId.values()) {
      await s.reset();
      await s.start();
    }
    if (this.definition.usesVirtualOS) {
      this.kernel.resetAll();
    }
    await this.definition.setupFixtures(this.buildExecutionContext());

    const count = await sharedSnapshotManager.replayActionTrace(
      actions,
      (act) => this.executeRecordedAction(act),
      onStep,
      stepDelayMs,
    );
    this.notify();
    return count;
  }

  public diffAgainstInitial(target?: PlatformSnapshot): SnapshotDiffItem[] {
    const initial =
      this.snapshots.find((s) => s.kind === 'initial') ??
      this.snapshots[this.snapshots.length - 1];
    if (!initial) return [];

    const current =
      target ??
      sharedSnapshotManager.captureSnapshot({
        label: 'Live State',
        kind: 'current',
        scope: 'scenario',
        scopeId: this.definition.id,
        deviceId: this.definition.primaryDeviceId,
        sessions: Array.from(this.sessionsByModuleId.values()),
        kernel: this.definition.usesVirtualOS ? this.kernel : null,
        activeFaultIds: this.getActiveFaultIds(),
        actionTrace: [...this.actionTrace],
      });
    return sharedSnapshotManager.diffSnapshots(initial, current);
  }

  public async generateReport(persistToDb = true): Promise<InvestigationReport> {
    const initialSnap = this.snapshots.find((s) => s.kind === 'initial');
    const diffs = this.diffAgainstInitial();
    const timelineEvents = sharedDiagnosticsService.listTimelineEvents({
      scopeId: this.definition.id,
    });

    const initialConditions: string[] = [
      `Primary device: ${this.definition.primaryDeviceId}`,
      `Required modules: ${this.definition.requiredModules.map((m) => m.moduleId).join(', ') || 'Virtual OS only'}`,
      `Initial injected faults: ${
        this.definition.initialFaultIds.length > 0
          ? this.definition.initialFaultIds.join(', ')
          : 'None'
      }`,
      ...(initialSnap ? [`Baseline snapshot: ${initialSnap.id}`] : []),
    ];

    const tasksAttempted = this.definition.tasks.map((t) => {
      const rt = this.taskStates[t.id];
      return {
        id: t.id,
        title: t.title,
        status:
          rt?.status === 'completed'
            ? ('completed' as const)
            : rt?.status === 'failed'
              ? ('failed' as const)
              : ('pending' as const),
        feedback: rt?.lastFeedback ?? undefined,
      };
    });

    const discoveredIssues = [
      ...this.getActiveFaultIds().map((fid) => `Active fault still present: ${fid}`),
      ...timelineEvents
        .filter((e) => e.category === 'fault-injected' || e.category === 'validation-failure')
        .slice(0, 10)
        .map((e) => e.description),
    ];

    const correctiveActions = this.actionTrace
      .filter((a) => a.action !== 'inject')
      .slice(-20)
      .map((a) => `[#${a.sequence}] ${a.targetType}:${a.targetId} -> ${a.action}`);

    const report = sharedReportGenerator.generate({
      scopeType: 'scenario',
      scopeId: this.definition.id,
      title: this.definition.title,
      deviceId: this.definition.primaryDeviceId,
      overview: this.definition.summary,
      initialConditions,
      tasksAttempted,
      discoveredIssues: Array.from(new Set(discoveredIssues)),
      correctiveActions,
      finalOutcome: `Scenario status=${this.status}; ${tasksAttempted.filter((t) => t.status === 'completed').length}/${tasksAttempted.length} tasks passed; ${this.getActiveFaultIds().length} active fault(s) remaining.`,
      timelineEvents,
      diffs,
    });

    this.hasGeneratedReport = true;
    this.lastReport = report;
    if (persistToDb) {
      await sharedReportGenerator.persistReport(report);
    }
    this.notify();
    return report;
  }

  private async disposeOwnedSessions(): Promise<void> {
    for (const session of this.sessionsByModuleId.values()) {
      try {
        await this.engine.disposeSession(session.sessionId);
      } catch {
        // Ignore if engine was reset/disposed externally
      }
    }
    this.sessionsByModuleId.clear();
  }

  public async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    await this.disposeOwnedSessions();
    this.listeners.clear();
    sharedDiagnosticsService.setActiveScenarioSummary(null);
  }
}

export class ScenarioRegistryManager {
  private orchestrators = new Map<string, ScenarioOrchestrator>();
  private listeners = new Set<() => void>();

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  public getOrCreate(scenarioId: string): ScenarioOrchestrator {
    const existing = this.orchestrators.get(scenarioId);
    if (existing) return existing;
    const def = MULTI_SYSTEM_SCENARIOS.find((s) => s.id === scenarioId);
    if (!def) {
      throw new Error(`Unknown advanced scenario '${scenarioId}'.`);
    }
    const orch = new ScenarioOrchestrator(def);
    orch.subscribe(() => this.notify());
    this.orchestrators.set(scenarioId, orch);
    return orch;
  }

  public getExisting(scenarioId: string): ScenarioOrchestrator | undefined {
    return this.orchestrators.get(scenarioId);
  }

  public listStatuses(): Record<string, ScenarioRunState> {
    const out: Record<string, ScenarioRunState> = {};
    for (const [id, orch] of this.orchestrators.entries()) {
      out[id] = orch.getRunState();
    }
    return out;
  }

  public async disposeScenario(scenarioId: string): Promise<void> {
    const orch = this.orchestrators.get(scenarioId);
    if (orch) {
      await orch.dispose();
      this.orchestrators.delete(scenarioId);
      this.notify();
    }
  }
}

export const sharedScenarioManager = new ScenarioRegistryManager();
