'use client';

import React, { useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, ShieldAlert, Wrench } from 'lucide-react';
import { CONTROLLED_FAULT_LIBRARY } from '@/core/faults/FaultLibrary';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface FaultInjectionPanelProps {
  activeFaultIds: string[];
  allowedFaultIds?: string[];
  availableModuleIds?: string[];
  usesVirtualOS?: boolean;
  onInjectFault: (faultId: string) => Promise<{ ok: boolean; summary: string }>;
  onClearFault: (faultId: string) => Promise<{ ok: boolean; summary: string }>;
}

export function FaultInjectionPanel({
  activeFaultIds,
  allowedFaultIds,
  availableModuleIds,
  usesVirtualOS = true,
  onInjectFault,
  onClearFault,
}: FaultInjectionPanelProps) {
  const [filterMode, setFilterMode] = useState<'compatible' | 'all'>('compatible');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyFaultId, setBusyFaultId] = useState<string | null>(null);

  const faults = useMemo(() => {
    return CONTROLLED_FAULT_LIBRARY.filter((fault) => {
      if (allowedFaultIds && allowedFaultIds.length > 0 && filterMode === 'compatible') {
        return allowedFaultIds.includes(fault.id);
      }
      if (filterMode === 'all') return true;
      if (fault.targetKind === 'virtual-os') {
        return usesVirtualOS;
      }
      if (availableModuleIds) {
        return availableModuleIds.includes(fault.targetModuleId);
      }
      return true;
    });
  }, [allowedFaultIds, availableModuleIds, filterMode, usesVirtualOS]);

  const handleToggle = async (faultId: string, isActive: boolean) => {
    setBusyFaultId(faultId);
    try {
      const res = isActive ? await onClearFault(faultId) : await onInjectFault(faultId);
      setStatusMessage(res.summary);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Fault operation failed.');
    } finally {
      setBusyFaultId(null);
    }
  };

  return (
    <section
      aria-label="Controlled fault injection panel"
      className="rounded-lg border border-border bg-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs text-amber-400">
            <ShieldAlert className="h-4 w-4" />
            <span>CONTROLLED FAULT INJECTION</span>
          </div>
          <h3 className="font-display text-base font-semibold text-foreground mt-0.5">
            Synthetic Misconfiguration &amp; Recovery Catalog ({activeFaultIds.length} active)
          </h3>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFilterMode('compatible')}
            className={cn(
              'rounded border px-2.5 py-1 font-mono cursor-pointer transition-colors',
              filterMode === 'compatible'
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-border bg-background text-muted-foreground hover:text-foreground',
            )}
          >
            In Scope
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={cn(
              'rounded border px-2.5 py-1 font-mono cursor-pointer transition-colors',
              filterMode === 'all'
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-border bg-background text-muted-foreground hover:text-foreground',
            )}
          >
            Full Catalog ({CONTROLLED_FAULT_LIBRARY.length})
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded border border-border bg-background px-3 py-2 text-xs font-mono text-foreground">
          {statusMessage}
        </div>
      )}

      {faults.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded">
          No fault templates target the currently mounted modules. Switch to Full Catalog to review all 12 faults.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {faults.map((fault) => {
            const isActive = activeFaultIds.includes(fault.id);
            const targetInScope =
              fault.targetKind === 'virtual-os'
                ? usesVirtualOS
                : !availableModuleIds || availableModuleIds.includes(fault.targetModuleId);

            return (
              <div
                key={fault.id}
                className={cn(
                  'rounded border p-4 space-y-2.5 text-xs flex flex-col justify-between',
                  isActive
                    ? 'border-amber-500/50 bg-amber-950/15'
                    : 'border-border bg-background/60',
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-foreground">{fault.name}</div>
                    <span
                      className={cn(
                        'font-mono text-[11px] uppercase shrink-0',
                        isActive ? 'text-amber-400' : 'text-emerald-400',
                      )}
                    >
                      {isActive ? 'ACTIVE FAULT' : 'NOMINAL'}
                    </span>
                  </div>

                  <div className="font-mono text-[11px] text-muted-foreground">
                    {fault.targetModuleId} · {fault.category} · {fault.severity.toUpperCase()}
                  </div>

                  <p className="text-muted-foreground leading-relaxed">{fault.description}</p>

                  <ul className="space-y-0.5 text-[11px] text-slate-300 font-mono">
                    {fault.symptoms.map((sym) => (
                      <li key={sym}>· {sym}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                  <span className="text-[11px] text-sky-300 truncate max-w-[60%]">
                    Fix: {fault.validationHint}
                  </span>
                  <Button
                    size="sm"
                    variant={isActive ? 'default' : 'outline'}
                    disabled={!targetInScope || busyFaultId === fault.id}
                    onClick={() => handleToggle(fault.id, isActive)}
                  >
                    {isActive ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Clear Fault</span>
                      </>
                    ) : (
                      <>
                        {targetInScope ? (
                          <AlertOctagon className="h-3.5 w-3.5" />
                        ) : (
                          <Wrench className="h-3.5 w-3.5" />
                        )}
                        <span>{targetInScope ? 'Inject Fault' : 'Module Absent'}</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
