import type { DeviceProfile } from '@/types/device';
import { createSeededPrng } from '@/core/simulation/data/seededPrng';
import type { SimulationEventBus } from '@/core/simulation/core/SimulationEventBus';
import type { SimulationScheduler } from '@/core/simulation/core/SimulationScheduler';
import type { SimulationLogger } from '@/core/simulation/diagnostics/SimulationLogger';
import type { ManagedPeripheralSet } from '@/core/simulation/peripherals';
import type {
  DeviceId,
  SimulationContext,
  SimulationEventPayloadMap,
  SimulationEventType,
  SimulationLogLevel,
} from '@/core/simulation/types';

export function createSimulationContext(params: {
  sessionId: string;
  deviceId: DeviceId;
  moduleId: string;
  deviceProfile: DeviceProfile;
  peripherals: ManagedPeripheralSet;
  eventBus: SimulationEventBus;
  scheduler: SimulationScheduler;
  logger: SimulationLogger;
  seed: number;
  onWarning?: () => void;
  onError?: () => void;
}): SimulationContext {
  const prng = createSeededPrng(params.seed);

  return {
    sessionId: params.sessionId,
    deviceId: params.deviceId,
    moduleId: params.moduleId,
    deviceProfile: params.deviceProfile,
    peripherals: params.peripherals,
    prng,
    emit<K extends SimulationEventType>(type: K, payload: SimulationEventPayloadMap[K]): void {
      params.eventBus.publish(type, payload, {
        source: `module:${params.moduleId}`,
        sessionId: params.sessionId,
      });
    },
    log(level: SimulationLogLevel, message: string, data?: Record<string, unknown>): void {
      if (level === 'warn') params.onWarning?.();
      if (level === 'error') params.onError?.();
      params.logger.record({
        level,
        category: 'module',
        sessionId: params.sessionId,
        deviceId: params.deviceId,
        moduleId: params.moduleId,
        message,
        data,
      });
    },
    scheduleInterval(taskId: string, intervalMs: number, callback: () => void): void {
      params.scheduler.scheduleInterval(taskId, intervalMs, callback);
    },
    scheduleTimeout(taskId: string, delayMs: number, callback: () => void): void {
      params.scheduler.scheduleTimeout(taskId, delayMs, callback);
    },
    cancelTask(taskId: string): void {
      params.scheduler.cancelTask(taskId);
    },
    getVirtualTimeMs(): number {
      return params.scheduler.getVirtualTimeMs();
    },
  };
}
