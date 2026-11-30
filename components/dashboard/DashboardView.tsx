'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Cpu,
  Radio,
  CircuitBoard,
  Network,
  Box,
  FolderArchive,
  GraduationCap,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import { APP_ROUTES } from '@/config/navigation';
import { DESIGN_TOKENS } from '@/config/design-tokens';
import { getDeviceProfile, listDeviceProfiles } from '@/core/devices/profiles';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useAcademyStore } from '@/stores/useAcademyStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { getOverallAcademySummary } from '@/core/academy/progression';
import { sharedSnapshotManager } from '@/core/snapshots/SnapshotManager';
import type { PlatformSnapshot } from '@/core/snapshots/SnapshotSchema';
import { APP_VERSION } from '@/core/diagnostics/DiagnosticsService';
import { EmptyStatePanel } from '@/components/shared/EmptyStatePanel';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const LAB_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'protocol-lab': Radio,
  'electronics-lab': CircuitBoard,
  'network-lab': Network,
  'hardware-studio': Box,
};

export function DashboardView() {
  const selectedDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const academyHydrated = useAcademyStore((state) => state.hydrated);
  const hydrateAcademy = useAcademyStore((state) => state.hydrateAcademy);
  const academyProgress = useAcademyStore((state) => state.progress);
  const protocolHydrated = useProtocolProgressStore((state) => state.hydrated);
  const hydrateProgress = useProtocolProgressStore((state) => state.hydrateProgress);
  const protocolHistory = useProtocolProgressStore((state) => state.progress.history);
  const [recentSnapshots, setRecentSnapshots] = React.useState<PlatformSnapshot[]>([]);

  React.useEffect(() => {
    if (!academyHydrated) {
      hydrateAcademy();
    }
    if (!protocolHydrated) {
      hydrateProgress();
    }
    let active = true;
    void sharedSnapshotManager
      .listPersistedSnapshots()
      .then((snaps) => {
        if (active) setRecentSnapshots(snaps.slice(0, 3));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [academyHydrated, hydrateAcademy, hydrateProgress, protocolHydrated]);

  const academySummary = getOverallAcademySummary(academyProgress);
  const hasAcademyActivity =
    academySummary.lessonsCompleted > 0 ||
    academySummary.missionsCompleted > 0 ||
    academySummary.assessmentsPassed > 0 ||
    academySummary.scenariosCompleted > 0;

  const hasSavedExperiments = recentSnapshots.length > 0 || protocolHistory.length > 0;

  const profiles = listDeviceProfiles();
  const activeProfile = getDeviceProfile(selectedDeviceId);
  const labRoutes = APP_ROUTES.filter((route) => route.group === 'laboratories');
  const quickRoutes = APP_ROUTES.filter(
    (route) => route.group === 'learning' || route.group === 'system',
  );

  return (
    <div className="space-y-10">
      {/* 1. Welcome and product identity */}
      <section className="lab-grid-surface rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono text-emerald-400">{DESIGN_TOKENS.brand.tagline}</span>
            <span aria-hidden="true">·</span>
            <span>Release v{APP_VERSION}</span>
            <span aria-hidden="true">·</span>
            <span>Browser-Isolated Educational Simulator</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            {DESIGN_TOKENS.brand.name}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
            {DESIGN_TOKENS.brand.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild>
              <Link href="/devices">
                <span>Select Virtual Device</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/hardware-studio">
                <Box className="h-4 w-4" />
                <span>Open 3D Hardware Studio</span>
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/simulation">
                <Activity className="h-4 w-4" />
                <span>Simulation Engine</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 2. Virtual device launch section */}
      <section aria-label="Virtual device launch section" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              Virtual Device Launchpad
            </h2>
            <p className="text-sm text-muted-foreground">
              Inspect hardware configuration profiles and launch device simulators.
            </p>
          </div>
          <Link
            href="/devices"
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0"
          >
            Compare profiles
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((profile) => {
            const isSelected = profile.id === selectedDeviceId;
            return (
              <div
                key={profile.id}
                className={cn(
                  'rounded-lg border bg-card p-6 flex flex-col justify-between gap-5 transition-colors',
                  isSelected ? 'border-primary/70' : 'border-border',
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Cpu className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-mono text-foreground">{profile.codeName}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {profile.hardware.certainty === 'provisional'
                          ? 'Provisional Spec'
                          : 'Reference Spec'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDeviceId(profile.id)}
                      className={cn(
                        'text-xs font-medium cursor-pointer transition-colors',
                        isSelected
                          ? 'text-emerald-400'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {isSelected ? 'Active target' : 'Set active'}
                    </button>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {profile.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{profile.tagline}</p>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">{profile.summary}</p>

                  <div className="border-t border-border pt-3 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-muted-foreground">Display</div>
                      <div className="mt-0.5 font-mono text-foreground truncate">
                        {profile.display.resolution}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Capabilities</div>
                      <div className="mt-0.5 font-mono tabular-nums text-foreground">
                        {profile.capabilityIds.length} registered
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
                  <span className="text-xs text-muted-foreground">{profile.formFactor}</span>
                  <Button asChild size="sm" variant={isSelected ? 'default' : 'secondary'}>
                    <Link href={`/devices/${profile.slug}`}>
                      <span>Open {profile.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Laboratory access section */}
      <section aria-label="Laboratory access section" className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">Laboratories</h2>
          <p className="text-sm text-muted-foreground">
            Interactive synthetic laboratories for RF protocols, digital electronics, Linux networking, and 3D hardware inspection.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {labRoutes.map((route) => {
            const Icon = LAB_ICONS[route.id] ?? Box;
            return (
              <Link
                key={route.id}
                href={route.href}
                className="group rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-slate-700 hover:bg-secondary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <Icon className="h-4 w-4 text-primary shrink-0" />
                    <span className="font-mono text-emerald-400">Active Lab</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-foreground group-hover:text-emerald-300 transition-colors">
                    {route.label}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {route.description}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <span>Open laboratory</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4 & 5. Recent experiments + Learning progress */}
      <section aria-label="Experiments and learning status" className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-foreground">Recent Experiments</h2>
          {hasSavedExperiments ? (
            <div className="rounded-lg border border-border bg-card p-6 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-emerald-400">IndexedDB + Local History</span>
                <span className="font-mono text-foreground tabular-nums">
                  {recentSnapshots.length} snapshots · {protocolHistory.length} runs
                </span>
              </div>
              <ul className="space-y-1.5 text-muted-foreground">
                {recentSnapshots.map((snap) => (
                  <li key={snap.id} className="truncate font-mono text-foreground">
                    [Snapshot] {snap.label} ({snap.deviceId})
                  </li>
                ))}
                {protocolHistory.slice(0, 3 - recentSnapshots.length).map((run) => (
                  <li key={run.id} className="truncate font-mono text-foreground">
                    [{run.labId}] {run.actionSummary}
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <Button asChild size="sm" variant="secondary">
                  <Link href="/experiments">
                    <FolderArchive className="h-3.5 w-3.5" />
                    <span>Open Experiments Archive</span>
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <EmptyStatePanel
              icon={<FolderArchive className="h-4 w-4" />}
              title="No Saved Experiments Yet"
              description="Run a laboratory experiment or capture a state checkpoint inside Sandbox or Scenarios to store local IndexedDB snapshots and history."
              actionLabel="Open Experiments Archive"
              actionHref="/experiments"
            />
          )}
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-foreground">Learning Progress</h2>
          {hasAcademyActivity ? (
            <div className="rounded-lg border border-border bg-card p-6 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-emerald-400">Academy Active</span>
                <span className="font-mono text-foreground tabular-nums">
                  {academySummary.overallCompletionPercent}% Overall
                </span>
              </div>
              <div className="text-sm font-medium text-foreground">
                {academySummary.lessonsCompleted}/{academySummary.lessonsTotal} lessons ·{' '}
                {academySummary.missionsCompleted}/{academySummary.missionsTotal} missions ·{' '}
                {academySummary.scenariosCompleted}/{academySummary.scenariosTotal} scenarios
              </div>
              <div className="pt-1">
                <Button asChild size="sm" variant="secondary">
                  <Link href="/academy">
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span>Continue Academy</span>
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <EmptyStatePanel
              icon={<GraduationCap className="h-4 w-4" />}
              title="Curriculum Not Started"
              description="Interactive lessons, practical simulator missions, scenarios, and knowledge checks are ready in the Academy. Complete a lesson or validate a mission to record real local progress."
              actionLabel="Open Academy"
              actionHref="/academy"
            />
          )}
        </div>
      </section>

      {/* 6 & 7. Quick navigation + System status */}
      <section aria-label="Quick navigation and system status" className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-lg border border-border bg-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-foreground">Quick Navigation</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {quickRoutes.map((route) => (
              <Link
                key={route.id}
                href={route.href}
                className="rounded-md border border-border bg-background/50 px-4 py-3 flex items-center justify-between gap-3 hover:bg-secondary/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{route.label}</div>
                  <div className="text-xs text-muted-foreground truncate">{route.href}</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-foreground">System Status</h2>
            <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
          </div>
          <div className="divide-y divide-border text-xs">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Release Version</span>
              <span className="font-mono text-emerald-400">v{APP_VERSION} · Production Release</span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Active Device Profile</span>
              <span className="font-mono text-foreground">{activeProfile.name}</span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Simulation Runtime</span>
              <Link href="/simulation" className="font-mono text-emerald-400 hover:underline">
                Control Center Active
              </Link>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Diagnostics &amp; Recovery</span>
              <Link href="/diagnostics" className="font-mono text-emerald-400 hover:underline">
                Diagnostics Center
              </Link>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Data Storage</span>
              <span className="font-mono text-muted-foreground">IndexedDB + LocalStorage (Client Only)</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
