import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import type { VirtualOSKernel } from '@/core/virtual-os/core/VirtualOSKernel';

export type FaultCategory =
  | 'gpio-config'
  | 'circuit-connectivity'
  | 'uart-mismatch'
  | 'spi-mismatch'
  | 'i2c-ack-failure'
  | 'vfs-permission'
  | 'os-service'
  | 'ipv4-config'
  | 'dns-resolution'
  | 'routing-table'
  | 'firewall-rule'
  | 'packet-loss-latency';

export type FaultSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface FaultExecutionContext {
  scopeId: string;
  sessionsByModuleId: Map<string, SimulationSession>;
  kernel: VirtualOSKernel;
}

export interface FaultApplyResult {
  ok: boolean;
  summary: string;
  details?: string;
}

export interface ControlledFaultDefinition {
  id: string;
  name: string;
  category: FaultCategory;
  severity: FaultSeverity;
  targetKind: 'simulation-module' | 'virtual-os';
  targetModuleId: string;
  description: string;
  symptoms: string[];
  validationHint: string;
  /** Deterministic action/state mutation introducing the controlled fault inside an isolated session/kernel. */
  inject: (ctx: FaultExecutionContext) => Promise<FaultApplyResult> | FaultApplyResult;
  /** Deterministic recovery restoring clean working baseline for this target. */
  clear: (ctx: FaultExecutionContext) => Promise<FaultApplyResult> | FaultApplyResult;
  /** Inspects real simulator or kernel state to check whether the fault condition is currently present. */
  isFaultPresent: (ctx: FaultExecutionContext) => boolean;
}
