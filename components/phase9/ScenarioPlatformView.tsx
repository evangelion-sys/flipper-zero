'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Activity, FlaskConical } from 'lucide-react';
import { ScenarioExplorerView } from '@/components/phase9/ScenarioExplorerView';
import { ScenarioWorkspace } from '@/components/phase9/ScenarioWorkspace';
import { FeatureErrorBoundary } from '@/components/shared/FeatureErrorBoundary';
import { Button } from '@/components/ui/button';

export function ScenarioPlatformView({
  initialScenarioId = null,
}: {
  initialScenarioId?: string | null;
}) {
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(initialScenarioId);

  return (
    <FeatureErrorBoundary
      featureName="Advanced Scenario Engine"
      scopeId={activeScenarioId ?? 'scenarios'}
      onReset={() => setActiveScenarioId(null)}
    >
      <div className="space-y-6">
        {!activeScenarioId && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/sandbox">
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Open Isolated Sandbox</span>
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/diagnostics">
                <Activity className="h-3.5 w-3.5" />
                <span>Platform Diagnostics</span>
              </Link>
            </Button>
          </div>
        )}

        {activeScenarioId ? (
          <ScenarioWorkspace
            key={activeScenarioId}
            scenarioId={activeScenarioId}
            onBack={() => setActiveScenarioId(null)}
          />
        ) : (
          <ScenarioExplorerView onOpenScenario={(id) => setActiveScenarioId(id)} />
        )}
      </div>
    </FeatureErrorBoundary>
  );
}
