'use client';

import type { DeviceId } from '@/types/device';
import { SimulationEngine } from '@/core/simulation/core/SimulationEngine';
import type {
  DeviceRuntimePowerState,
  StorageBridgeAdapter,
} from '@/core/simulation/types';
import { useFilesystemStore } from '@/stores/useFilesystemStore';

let sharedEngine: SimulationEngine | null = null;

export function getSharedSimulationEngine(): SimulationEngine {
  if (!sharedEngine || sharedEngine.isDisposed()) {
    sharedEngine = new SimulationEngine();
  }
  if (!sharedEngine.isInitialized()) {
    sharedEngine.initialize({ registerDefaults: true });
  }
  return sharedEngine;
}

export async function resetSharedSimulationEngine(): Promise<void> {
  if (sharedEngine && !sharedEngine.isDisposed()) {
    await sharedEngine.dispose();
  }
  sharedEngine = null;
}

/**
 * Bridges VirtualStorage inside simulation sessions directly to the Phase 2
 * browser-persisted virtual filesystem store when requested.
 */
export function createVfsStorageBridgeAdapter(): StorageBridgeAdapter {
  return {
    readNodes: () => useFilesystemStore.getState().nodes,
    writeNodes: (nodes) => {
      useFilesystemStore.setState({ nodes });
    },
  };
}

/**
 * Emits device power state transitions from Phase 2 device controls into the
 * central simulation engine so diagnostics and listeners stay synchronized.
 */
export function syncDevicePowerToEngine(
  deviceId: DeviceId,
  powerState: DeviceRuntimePowerState,
  instant = false,
): void {
  const engine = getSharedSimulationEngine();
  try {
    engine.setDevicePowerState(deviceId, powerState, { instant });
  } catch {
    // Ignore non-critical transition mismatch during rapid UI power toggles
  }
}
