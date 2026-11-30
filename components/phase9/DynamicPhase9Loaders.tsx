'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { FeatureErrorBoundary } from '@/components/shared/FeatureErrorBoundary';

function Phase9Skeleton({ label }: { label: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-8 text-center font-mono text-xs text-muted-foreground">
      Loading {label}...
    </div>
  );
}

const LazyScenarioPlatform = dynamic(
  () =>
    import('@/components/phase9/ScenarioPlatformView').then((m) => m.ScenarioPlatformView),
  { ssr: false, loading: () => <Phase9Skeleton label="Advanced Scenario Engine" /> },
);

const LazySandboxWorkspace = dynamic(
  () =>
    import('@/components/phase9/SandboxWorkspaceView').then((m) => m.SandboxWorkspaceView),
  { ssr: false, loading: () => <Phase9Skeleton label="Isolated Simulation Sandbox" /> },
);

const LazyDiagnosticsCenter = dynamic(
  () =>
    import('@/components/phase9/DiagnosticsCenterView').then((m) => m.DiagnosticsCenterView),
  { ssr: false, loading: () => <Phase9Skeleton label="Platform Diagnostics Center" /> },
);

const LazyExperimentsHub = dynamic(
  () =>
    import('@/components/phase9/ExperimentsHubView').then((m) => m.ExperimentsHubView),
  { ssr: false, loading: () => <Phase9Skeleton label="Saved Experiments Hub" /> },
);

export function DynamicScenarioPlatform({
  initialScenarioId = null,
}: {
  initialScenarioId?: string | null;
}) {
  return <LazyScenarioPlatform initialScenarioId={initialScenarioId} />;
}

export function DynamicSandboxWorkspace() {
  return (
    <FeatureErrorBoundary featureName="Isolated Sandbox">
      <LazySandboxWorkspace />
    </FeatureErrorBoundary>
  );
}

export function DynamicDiagnosticsCenter() {
  return (
    <FeatureErrorBoundary featureName="Diagnostics Center">
      <LazyDiagnosticsCenter />
    </FeatureErrorBoundary>
  );
}

export function DynamicExperimentsHub() {
  return (
    <FeatureErrorBoundary featureName="Saved Experiments">
      <LazyExperimentsHub />
    </FeatureErrorBoundary>
  );
}
