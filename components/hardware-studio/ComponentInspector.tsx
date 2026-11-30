'use client';

import React from 'react';
import {
  Crosshair,
  X,
  BookOpen,
  ExternalLink,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { DeviceId } from '@/types/device';
import {
  CATEGORY_LABELS,
  getComponentById,
  getComponentsForDevice,
  VERIFICATION_LABELS,
} from '@/core/hardware-studio';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ComponentInspectorProps {
  deviceId: DeviceId;
  selectedComponentId: string | null;
  educationalMode: boolean;
  onToggleEducationalMode: (enabled: boolean) => void;
  onFocusComponent: () => void;
  onClearSelection: () => void;
  onSelectComponent: (componentId: string) => void;
}

export function ComponentInspector({
  deviceId,
  selectedComponentId,
  educationalMode,
  onToggleEducationalMode,
  onFocusComponent,
  onClearSelection,
  onSelectComponent,
}: ComponentInspectorProps) {
  const component = getComponentById(deviceId, selectedComponentId);
  const quickComponents = getComponentsForDevice(deviceId).slice(0, 4);

  return (
    <div className="rounded-lg border border-border bg-card p-5 space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 className="font-display text-base font-semibold text-foreground">
            Component Inspector
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {component ? CATEGORY_LABELS[component.category] : 'Select any part on the 3D model'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="studio-edu-mode"
            className="text-[11px] font-medium text-muted-foreground cursor-pointer"
          >
            Edu Mode
          </label>
          <Switch
            id="studio-edu-mode"
            checked={educationalMode}
            onCheckedChange={onToggleEducationalMode}
          />
        </div>
      </div>

      {!component ? (
        <div className="space-y-4 text-xs">
          <div className="rounded-md border border-dashed border-border bg-background/60 p-4 space-y-2">
            <div className="flex items-center gap-2 font-medium text-foreground">
              <Layers className="h-4 w-4 text-primary shrink-0" />
              <span>Interactive Hardware Exploration</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Click any hardware element in the 3D canvas or pick an entry from the component list
              to inspect its location, verified vs. approximate status, technical notes, and
              educational subsystem role.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-foreground">Quick Inspect Shortcuts</div>
            <div className="grid gap-1.5">
              {quickComponents.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectComponent(item.id)}
                  className="rounded border border-border bg-background px-3 py-2 text-left hover:bg-secondary transition-colors cursor-pointer"
                >
                  <div className="font-medium text-foreground truncate">{item.name}</div>
                  <div className="text-[11px] font-mono text-muted-foreground truncate">
                    {CATEGORY_LABELS[item.category]} ·{' '}
                    {VERIFICATION_LABELS[item.verificationStatus].label}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          {/* Header + Actions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-muted-foreground">
                {CATEGORY_LABELS[component.category]}
              </span>
              <span className={cn('font-semibold', VERIFICATION_LABELS[component.verificationStatus].toneClass)}>
                Status: {VERIFICATION_LABELS[component.verificationStatus].label}
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground leading-snug">
              {component.name}
            </h3>
            <p className="text-muted-foreground leading-relaxed">{component.description}</p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" size="sm" variant="secondary" onClick={onFocusComponent}>
                <Crosshair className="h-3.5 w-3.5" />
                <span>Focus Camera</span>
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onClearSelection}>
                <X className="h-3.5 w-3.5" />
                <span>Clear Selection</span>
              </Button>
            </div>
          </div>

          {/* Location & Technical Specs */}
          <div className="border-t border-border pt-3 space-y-2.5">
            <div>
              <div className="text-[11px] font-medium text-muted-foreground">Location</div>
              <div className="text-xs font-mono text-foreground mt-0.5">{component.location}</div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-muted-foreground mb-1">
                Technical Specifications &amp; Accuracy Notes
              </div>
              <ul className="space-y-1 text-foreground">
                {component.specifications.map((spec, idx) => (
                  <li key={idx} className="leading-relaxed">
                    · {spec}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Educational Inspection Deep Dive */}
          {educationalMode && (
            <div className="border-t border-border pt-3 space-y-2.5">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <BookOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Educational Inspection</span>
              </div>

              <div className="space-y-2 rounded-md border border-border bg-background/60 p-3">
                <div>
                  <span className="font-medium text-foreground">What it is: </span>
                  <span className="text-muted-foreground">
                    {component.educationalExplanation.whatItIs}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-foreground">General purpose: </span>
                  <span className="text-muted-foreground">
                    {component.educationalExplanation.generalPurpose}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-foreground">Device role: </span>
                  <span className="text-muted-foreground">
                    {component.educationalExplanation.deviceRole}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-foreground">Subsystem: </span>
                  <span className="font-mono text-emerald-400">
                    {component.educationalExplanation.relatedSubsystem}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-foreground">Simulation Lab link: </span>
                  <span className="font-mono text-muted-foreground">
                    {component.educationalExplanation.futureSimulationModule}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Source & Documentation Provenance */}
          <div className="border-t border-border pt-3 space-y-1.5">
            <div className="flex items-start gap-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
              <div>
                <div>{VERIFICATION_LABELS[component.verificationStatus].summary}</div>
                <div className="font-mono text-foreground mt-1">
                  Source: {component.sourceReference}
                </div>
              </div>
            </div>

            {component.documentationUrl && (
              <a
                href={component.documentationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline pt-1"
              >
                <span>Open Official Reference Documentation</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
