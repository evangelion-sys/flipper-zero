import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Clock } from 'lucide-react';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { Button } from '@/components/ui/button';
import { capabilityRegistry } from '@/core/devices/capabilities/registry';

interface PhasePlaceholderViewProps {
  title: string;
  description: string;
  kicker: string;
  phaseLabel: string;
  plannedObjectives: string[];
  targetRouteFilter?: string;
  safetyBoundaryNote: string;
}

export function PhasePlaceholderView({
  title,
  description,
  kicker,
  phaseLabel,
  plannedObjectives,
  targetRouteFilter,
  safetyBoundaryNote,
}: PhasePlaceholderViewProps) {
  const relatedCapabilities = targetRouteFilter
    ? capabilityRegistry.listAll().filter((cap) => cap.targetRoute === targetRouteFilter)
    : [];

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title={title}
        description={description}
        kicker={kicker}
        statusText={phaseLabel}
        actions={
          <Button asChild variant="secondary">
            <Link href="/devices">
              <span>Inspect Device Profiles</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-7 rounded-lg border border-border bg-card p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Planned Purpose &amp; Scope
              </h2>
              <p className="text-xs text-muted-foreground">
                This route is intentionally scaffolded in Phase 1. Simulation logic is deferred to
                keep module boundaries clean.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 shrink-0">
              <Clock className="h-3.5 w-3.5" />
              <span>{phaseLabel}</span>
            </div>
          </div>

          <ul className="divide-y divide-border border-t border-border">
            {plannedObjectives.map((objective, idx) => (
              <li key={objective} className="py-3 flex items-baseline gap-3 text-sm">
                <span className="font-mono tabular-nums text-xs text-emerald-400 shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span className="text-foreground">{objective}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-border pt-4 flex items-start gap-3 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed">{safetyBoundaryNote}</p>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Registered Capability Contracts
            </h2>
            <p className="text-xs text-muted-foreground">
              Typed descriptors registered in the Phase 1 capability registry.
            </p>
          </div>

          {relatedCapabilities.length > 0 ? (
            <div className="divide-y divide-border border-t border-border">
              {relatedCapabilities.map((cap) => (
                <div key={cap.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{cap.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {cap.certainty === 'provisional' ? 'Provisional' : 'Reference'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{cap.summary}</p>
                  <p className="text-xs text-emerald-400">{cap.safetyBoundary}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="border-t border-border pt-4 space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                No active runtime modules are mounted in Phase 1. Explore the Flipper Zero and
                Flipper One configuration profiles to review architecture readiness.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href="/devices/zero">Flipper Zero Profile</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href="/devices/one">Flipper One Profile</Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
