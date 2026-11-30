'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Box, Cpu, ShieldAlert, ShieldCheck } from 'lucide-react';
import { listDeviceProfiles } from '@/core/devices/profiles';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function DeviceSelectionView() {
  const selectedDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const profiles = listDeviceProfiles();

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Virtual Devices"
        description="Compare and select between the Flipper Zero embedded microcontroller profile and the provisional Flipper One Linux workbench profile."
        kicker="Device Profile Architecture"
        statusText="Hardware Profiles Ready"
      />

      <div className="grid gap-6 lg:grid-cols-2 items-stretch">
        {profiles.map((profile) => {
          const isSelected = profile.id === selectedDeviceId;
          const isProvisional = profile.hardware.certainty === 'provisional';

          return (
            <section
              key={profile.id}
              className={cn(
                'rounded-lg border bg-card p-6 flex flex-col justify-between gap-6 transition-colors',
                isSelected ? 'border-primary' : 'border-border',
              )}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Cpu className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-mono text-foreground">{profile.codeName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{profile.formFactor}</span>
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      {profile.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDeviceId(profile.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      'px-3 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      isSelected
                        ? 'border-primary bg-secondary text-foreground'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {isSelected ? 'Selected' : 'Select Active'}
                  </button>
                </div>

                <p className="text-sm text-muted-foreground leading-relaxed">{profile.summary}</p>

                <div className="border-t border-border pt-4 divide-y divide-border text-xs">
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-muted-foreground">Display Profile</span>
                    <span className="font-mono text-foreground">{profile.display.resolution}</span>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-muted-foreground">Processor / SoC</span>
                    <span className="font-mono text-foreground">
                      {profile.hardware.processorSummary}
                    </span>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-muted-foreground">Virtual Environment</span>
                    <span className="font-mono text-foreground">
                      {profile.operatingEnvironment.environmentName}
                    </span>
                  </div>
                  <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <span className="text-muted-foreground">Expansion</span>
                    <span className="font-mono text-foreground">
                      {profile.expansion.interfaces.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="rounded-md border border-border bg-background/60 p-3.5 flex items-start gap-2.5 text-xs">
                  {isProvisional ? (
                    <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  )}
                  <p className="text-muted-foreground leading-relaxed">
                    {profile.hardware.referenceDisclosure}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <span className="font-mono text-xs text-muted-foreground">
                  {profile.capabilityIds.length} capabilities · {profile.plannedModules.length}{' '}
                  planned modules
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDeviceId(profile.id)}
                  >
                    <Link href="/hardware-studio">
                      <Box className="h-3.5 w-3.5" />
                      <span>3D Studio</span>
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/devices/${profile.slug}`}>
                      <span>Inspect {profile.name}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
