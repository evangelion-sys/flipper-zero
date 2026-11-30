import { getFaultDefinitionById, CONTROLLED_FAULT_LIBRARY } from '@/core/faults/FaultLibrary';
import type { ControlledFaultDefinition, FaultExecutionContext } from '@/core/faults/types';
import type { SimulationEngine } from '@/core/simulation/core/SimulationEngine';

export interface FaultInjectionLog {
  faultId: string;
  action: 'injected' | 'cleared';
  timestampMs: number;
  summary: string;
}

export class FaultInjector {
  public listAvailableFaults(): readonly ControlledFaultDefinition[] {
    return CONTROLLED_FAULT_LIBRARY;
  }

  public getFault(faultId: string): ControlledFaultDefinition | undefined {
    return getFaultDefinitionById(faultId);
  }

  public async injectFault(
    faultId: string,
    ctx: FaultExecutionContext,
    engine?: SimulationEngine,
  ): Promise<{ ok: boolean; summary: string }> {
    const def = getFaultDefinitionById(faultId);
    if (!def) {
      return { ok: false, summary: `Unknown fault definition '${faultId}'.` };
    }
    const res = await def.inject(ctx);
    if (res.ok && engine) {
      engine.publish('fault:injected', {
        scopeId: ctx.scopeId,
        faultId: def.id,
        category: def.category,
        targetModuleId: def.targetModuleId,
        summary: res.summary,
      });
    }
    return { ok: res.ok, summary: res.summary };
  }

  public async clearFault(
    faultId: string,
    ctx: FaultExecutionContext,
    engine?: SimulationEngine,
  ): Promise<{ ok: boolean; summary: string }> {
    const def = getFaultDefinitionById(faultId);
    if (!def) {
      return { ok: false, summary: `Unknown fault definition '${faultId}'.` };
    }
    const res = await def.clear(ctx);
    if (res.ok && engine) {
      engine.publish('fault:cleared', {
        scopeId: ctx.scopeId,
        faultId: def.id,
        summary: res.summary,
      });
    }
    return { ok: res.ok, summary: res.summary };
  }

  public detectActiveFaultIds(ctx: FaultExecutionContext): string[] {
    return CONTROLLED_FAULT_LIBRARY.filter((f) => f.isFaultPresent(ctx)).map((f) => f.id);
  }
}

export const sharedFaultInjector = new FaultInjector();
