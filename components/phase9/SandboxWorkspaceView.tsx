'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  Activity,
  Camera,
  Cpu,
  FileText,
  FlaskConical,
  Layers,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Trash2,
} from 'lucide-react';
import type { DeviceId } from '@/types/device';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import {
  SANDBOX_FIXTURE_PRESETS,
  sharedSandboxManager,
  type SandboxFixtureId,
} from '@/core/sandbox/SandboxManager';
import { MissionModuleControls } from '@/components/academy/MissionModuleControls';
import { IsolatedVirtualOSPanel } from '@/components/phase9/IsolatedVirtualOSPanel';
import { SnapshotManagerPanel } from '@/components/phase9/SnapshotManagerPanel';
import { FaultInjectionPanel } from '@/components/phase9/FaultInjectionPanel';
import { InvestigationTimelinePanel } from '@/components/phase9/InvestigationTimelinePanel';
import { InvestigationReportPanel } from '@/components/phase9/InvestigationReportPanel';
import { sharedDiagnosticsService } from '@/core/diagnostics/DiagnosticsService';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type SandboxTab = 'modules' | 'virtual-os' | 'snapshots' | 'faults' | 'timeline' | 'report';

function inferLabType(moduleId: string): string | undefined {
  if (moduleId.startsWith('electronics-')) return moduleId.replace('electronics-', '');
  if (moduleId.startsWith('protocol-')) return moduleId.replace('protocol-', '');
  return undefined;
}

export function SandboxWorkspaceView() {
  const engine = useMemo(() => getSharedSimulationEngine(), []);
  const allModules = useMemo(() => engine.listModules(), [engine]);

  const [rev, setRev] = useState(0);
  useSyncExternalStore(
    (cb) =>
      sharedSandboxManager.subscribe(() => {
        setRev((r) => r + 1);
        cb();
      }),
    () => rev,
    () => 0,
  );

  // Launcher form state (Interface 4)
  const [selectedFixtureId, setSelectedFixtureId] = useState<SandboxFixtureId>('embedded-bringup');
  const [titleInput, setTitleInput] = useState('Embedded Circuit & GPIO Bring-Up');
  const [deviceId, setDeviceId] = useState<DeviceId>('flipper-zero');
  const [selectedModules, setSelectedModules] = useState<string[]>([
    'electronics-workbench',
    'electronics-gpio',
    'electronics-logic-analyzer',
  ]);
  const [usesVirtualOS, setUsesVirtualOS] = useState(false);
  const [seedInput, setSeedInput] = useState('4200');
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Active sandbox workspace state (Interface 5)
  const activeSandbox = sharedSandboxManager.getActiveSandbox();
  const sandboxes = sharedSandboxManager.listSandboxes();
  const activeState = activeSandbox?.getState();
  const [activeTab, setActiveTab] = useState<SandboxTab>('modules');
  const [selectedActiveModule, setSelectedActiveModule] = useState<string>('');

  const handleSelectFixture = (fixtureId: SandboxFixtureId) => {
    setSelectedFixtureId(fixtureId);
    const preset = SANDBOX_FIXTURE_PRESETS.find((p) => p.id === fixtureId);
    if (preset) {
      setTitleInput(preset.title);
      setDeviceId(preset.defaultDeviceId);
      setSelectedModules([...preset.moduleIds]);
      setUsesVirtualOS(preset.usesVirtualOS);
    }
  };

  const toggleModuleSelection = (moduleId: string) => {
    setSelectedModules((prev) =>
      prev.includes(moduleId) ? prev.filter((m) => m !== moduleId) : [...prev, moduleId],
    );
  };

  const handleCreateSandbox = async () => {
    setLaunchError(null);
    if (selectedModules.length === 0 && !usesVirtualOS) {
      setLaunchError('Select at least one simulator module or enable the isolated Virtual OS.');
      return;
    }
    setBusy(true);
    try {
      const parsedSeed = Number.parseInt(seedInput, 10);
      const preset = SANDBOX_FIXTURE_PRESETS.find((p) => p.id === selectedFixtureId);
      const created = await sharedSandboxManager.createSandbox({
        title: titleInput,
        fixtureId: selectedFixtureId,
        deviceId,
        moduleIds: selectedModules,
        usesVirtualOS,
        seed: Number.isFinite(parsedSeed) ? parsedSeed : 4200,
        initialFaultIds: preset?.initialFaultIds ?? [],
      });
      setSelectedActiveModule(created.moduleIds[0] ?? '');
      setActiveTab(created.moduleIds.length > 0 ? 'modules' : 'virtual-os');
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : 'Failed to create sandbox.');
    } finally {
      setBusy(false);
    }
  };

  const currentModuleId =
    activeState && activeState.moduleIds.includes(selectedActiveModule)
      ? selectedActiveModule
      : activeState?.moduleIds[0] ?? '';

  const timelineEvents = activeState
    ? sharedDiagnosticsService.listTimelineEvents({ scopeId: activeState.id })
    : [];

  return (
    <div className="space-y-8">
      {/* Sandbox Launcher (Interface 4) */}
      <section
        aria-label="Isolated simulation sandbox launcher"
        className="rounded-lg border border-border bg-card p-5 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="font-mono text-xs text-emerald-400">
              ISOLATED SIMULATION SANDBOX
            </div>
            <h2 className="font-display text-xl font-semibold text-foreground mt-0.5">
              Sandbox Launcher &amp; Fixture Selector
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Create isolated device/module/OS environments disconnected from your main lab sessions and Academy progression.
            </p>
          </div>
          <div className="font-mono text-xs text-muted-foreground tabular-nums">
            Active Sandboxes: {sandboxes.length}
          </div>
        </div>

        {/* Preset Fixtures */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {SANDBOX_FIXTURE_PRESETS.map((preset) => {
            const selected = preset.id === selectedFixtureId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectFixture(preset.id)}
                className={cn(
                  'rounded border p-3 text-left text-xs space-y-1.5 cursor-pointer transition-colors',
                  selected
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : 'border-border bg-background/60 hover:border-slate-700',
                )}
              >
                <div className="font-medium text-foreground">{preset.title}</div>
                <p className="text-[11px] text-muted-foreground leading-snug">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Configuration Grid */}
        <div className="grid gap-4 lg:grid-cols-12 text-xs">
          <div className="lg:col-span-5 space-y-3">
            <label className="block space-y-1">
              <span className="text-muted-foreground block">Sandbox Name</span>
              <input
                type="text"
                aria-label="Sandbox Name"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className="w-full h-9 rounded border border-border bg-background px-3 text-foreground"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              {(['flipper-zero', 'flipper-one'] as const).map((did) => (
                <button
                  key={did}
                  type="button"
                  onClick={() => {
                    setDeviceId(did);
                    setSelectedModules((prev) =>
                      prev.filter((m) => engine.checkCompatibility(did, m).compatible),
                    );
                    if (did === 'flipper-one') setUsesVirtualOS(true);
                  }}
                  className={cn(
                    'rounded border px-3 py-2 text-left cursor-pointer',
                    deviceId === did
                      ? 'border-emerald-500/60 bg-emerald-500/10 text-foreground'
                      : 'border-border bg-background text-muted-foreground',
                  )}
                >
                  <div className="font-medium">{did === 'flipper-zero' ? 'Flipper Zero' : 'Flipper One'}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">{did}</div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-background/60 p-2.5">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={usesVirtualOS}
                  onChange={(e) => setUsesVirtualOS(e.target.checked)}
                />
                <span className="text-foreground">Include Isolated Flipper One Virtual OS</span>
              </label>
              <input
                type="number"
                aria-label="Sandbox PRNG Seed"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                className="w-24 h-7 rounded border border-border bg-background px-2 font-mono text-foreground"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Compatible Modules for {deviceId}
              </span>
              <span className="font-mono text-[11px] text-emerald-400">
                {selectedModules.length} selected
              </span>
            </div>
            <div className="grid gap-1.5 sm:grid-cols-2 max-h-44 overflow-y-auto pr-1">
              {allModules.map((mod) => {
                const compat = engine.checkCompatibility(deviceId, mod.id);
                const checked = selectedModules.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={cn(
                      'rounded border px-2.5 py-2 flex items-start gap-2 cursor-pointer',
                      !compat.compatible
                        ? 'border-border/50 bg-background/30 opacity-50 cursor-not-allowed'
                        : checked
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : 'border-border bg-background/60 hover:border-slate-700',
                    )}
                  >
                    <input
                      type="checkbox"
                      disabled={!compat.compatible}
                      checked={checked}
                      onChange={() => toggleModuleSelection(mod.id)}
                      className="mt-0.5"
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{mod.name}</div>
                      <div className="font-mono text-[10px] text-muted-foreground truncate">
                        {compat.compatible ? mod.id : compat.reason}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {launchError && (
          <div
            role="alert"
            className="rounded border border-red-500/40 bg-red-950/20 px-3 py-2 text-xs font-mono text-red-300"
          >
            {launchError}
          </div>
        )}

        <div className="flex justify-end border-t border-border pt-3">
          <Button size="sm" disabled={busy} onClick={handleCreateSandbox}>
            <FlaskConical className="h-3.5 w-3.5" />
            <span>{busy ? 'Creating Sandbox...' : 'Launch Isolated Sandbox'}</span>
          </Button>
        </div>
      </section>

      {/* Active Sandbox Workspace (Interface 5) */}
      {activeSandbox && activeState && (
        <section
          aria-label="Active sandbox workspace"
          className="space-y-5"
        >
          {/* Switcher if multiple sandboxes exist */}
          {sandboxes.length > 1 && (
            <div className="flex flex-wrap gap-2 text-xs">
              {sandboxes.map((sbx) => (
                <button
                  key={sbx.id}
                  type="button"
                  onClick={() => sharedSandboxManager.setActiveSandboxId(sbx.id)}
                  className={cn(
                    'rounded border px-3 py-1.5 font-mono cursor-pointer',
                    sbx.id === activeState.id
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-border bg-card text-muted-foreground',
                  )}
                >
                  {sbx.title} ({sbx.deviceId})
                </button>
              ))}
            </div>
          )}

          {/* Active Sandbox Header */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-emerald-400">
                  ACTIVE SANDBOX · {activeState.deviceId} · SEED {activeState.seed} · STATUS{' '}
                  {activeState.status.toUpperCase()}
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground mt-0.5">
                  {activeState.title}
                </h3>
                <div className="font-mono text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                  {activeState.moduleIds.length} module(s) · {activeState.activeFaultIds.length}{' '}
                  fault(s) · {activeState.snapshots.length} snapshot(s)
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeState.status === 'running' ? (
                  <Button size="sm" variant="secondary" onClick={() => activeSandbox.stop()}>
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop</span>
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => activeSandbox.start()}>
                    <Play className="h-3.5 w-3.5" />
                    <span>Start</span>
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => activeSandbox.resetAll()}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Full Reset</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => sharedSandboxManager.disposeSandbox(activeState.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Dispose Sandbox</span>
                </Button>
              </div>
            </div>

            {/* Sandbox Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3 text-xs">
              {(
                [
                  {
                    id: 'modules',
                    label: `Modules (${activeState.moduleIds.length})`,
                    Icon: Layers,
                    show: activeState.moduleIds.length > 0,
                  },
                  {
                    id: 'virtual-os',
                    label: 'Isolated Virtual OS',
                    Icon: Cpu,
                    show: activeState.usesVirtualOS,
                  },
                  {
                    id: 'snapshots',
                    label: `Snapshots (${activeState.snapshots.length})`,
                    Icon: Camera,
                    show: true,
                  },
                  {
                    id: 'faults',
                    label: `Fault Injection (${activeState.activeFaultIds.length})`,
                    Icon: ShieldAlert,
                    show: true,
                  },
                  {
                    id: 'timeline',
                    label: `Timeline (${timelineEvents.length})`,
                    Icon: Activity,
                    show: true,
                  },
                  { id: 'report', label: 'Export Report', Icon: FileText, show: true },
                ] as const
              )
                .filter((t) => t.show)
                .map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-medium cursor-pointer transition-colors',
                      activeTab === id
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
            </div>
          </div>

          {activeTab === 'modules' && activeState.moduleIds.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {activeState.moduleIds.map((mid) => (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => setSelectedActiveModule(mid)}
                      className={cn(
                        'rounded border px-2.5 py-1 font-mono text-xs cursor-pointer',
                        mid === currentModuleId
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {mid}
                    </button>
                  ))}
                </div>
                {currentModuleId && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => activeSandbox.resetModule(currentModuleId)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Only {currentModuleId}</span>
                  </Button>
                )}
              </div>

              {currentModuleId && (
                <MissionModuleControls
                  targetKind="simulation-module"
                  moduleId={currentModuleId}
                  labType={inferLabType(currentModuleId)}
                  moduleState={activeState.sessions[currentModuleId]?.moduleState ?? {}}
                  triggerModuleAction={(action, payload) => {
                    void activeSandbox.triggerModuleAction(currentModuleId, action, payload);
                  }}
                />
              )}
            </div>
          )}

          {activeTab === 'virtual-os' && activeState.usesVirtualOS && (
            <IsolatedVirtualOSPanel
              kernel={activeSandbox.getKernel()}
              onExecuteCommand={(cmd) => activeSandbox.executeShellCommand(cmd)}
              onControlService={(name, act) => activeSandbox.controlKernelService(name, act)}
              onChmodFile={(path, mode, actor) => activeSandbox.chmodKernelFile(path, mode, actor)}
              onConfigureNetwork={(nid, iface, cfg) =>
                activeSandbox.configureKernelNetwork(nid, iface, cfg)
              }
              onAddDnsRecord={(nid, rec) => activeSandbox.addKernelDnsRecord(nid, rec)}
              onRemoveFirewallRule={(nid, rid) =>
                activeSandbox.removeKernelFirewallRule(nid, rid)
              }
              onAddRoute={(nid, rt) => activeSandbox.addKernelRoute(nid, rt)}
              onLoadTopology={(tid) => activeSandbox.loadKernelTopology(tid)}
              onPing={(src, tgt, count) => activeSandbox.runKernelPing(src, tgt, count)}
              onSampleTelemetry={() => setRev((r) => r + 1)}
            />
          )}

          {activeTab === 'snapshots' && (
            <SnapshotManagerPanel
              snapshots={activeState.snapshots}
              currentActionTrace={activeState.actionTrace}
              onCaptureSnapshot={async (label) => {
                await activeSandbox.captureSnapshot(label, 'checkpoint', true);
              }}
              onRestoreSnapshot={(snap) => activeSandbox.restoreSnapshot(snap)}
              onReplayTrace={(actions, onStep) =>
                activeSandbox.replayActionTrace(actions, onStep)
              }
            />
          )}

          {activeTab === 'faults' && (
            <FaultInjectionPanel
              activeFaultIds={activeState.activeFaultIds}
              availableModuleIds={activeState.moduleIds}
              usesVirtualOS={activeState.usesVirtualOS}
              onInjectFault={(fid) => activeSandbox.injectFault(fid)}
              onClearFault={(fid) => activeSandbox.clearFault(fid)}
            />
          )}

          {activeTab === 'timeline' && (
            <InvestigationTimelinePanel
              events={timelineEvents}
              title={`Sandbox Timeline — ${activeState.title}`}
            />
          )}

          {activeTab === 'report' && (
            <InvestigationReportPanel
              report={activeSandbox.getLastReport()}
              onGenerateReport={() => activeSandbox.generateReport(true)}
            />
          )}
        </section>
      )}
    </div>
  );
}
