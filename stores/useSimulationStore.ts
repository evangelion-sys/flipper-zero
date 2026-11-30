'use client';

import { create } from 'zustand';
import type { DeviceId } from '@/types/device';
import {
  createVfsStorageBridgeAdapter,
  getSharedSimulationEngine,
  resetSharedSimulationEngine,
} from '@/core/simulation/adapters/ReactIntegration';
import {
  CreateSessionOptions,
  ModuleCompatibilityResult,
  SimulationEngineSnapshot,
  SimulationError,
  SimulationSpeed,
} from '@/core/simulation/types';

export interface SimulationStoreState {
  snapshot: SimulationEngineSnapshot | null;
  activeSessionId: string | null;
  lastError: { code: string; message: string } | null;
  subscriberCount: number;

  initializeEngine: () => void;
  retainSubscription: () => () => void;
  setActiveSessionId: (sessionId: string | null) => void;
  clearError: () => void;
  clearLogs: () => void;

  checkCompatibility: (deviceId: DeviceId, moduleId: string) => ModuleCompatibilityResult;
  createSession: (
    options: Omit<CreateSessionOptions, 'storageAdapter'> & { syncWithVfs?: boolean },
  ) => Promise<string | null>;
  startSession: (sessionId: string) => Promise<void>;
  pauseSession: (sessionId: string) => Promise<void>;
  resumeSession: (sessionId: string) => Promise<void>;
  stopSession: (sessionId: string) => Promise<void>;
  resetSession: (sessionId: string) => Promise<void>;
  stepSession: (sessionId: string, deltaMs?: number) => void;
  setSessionSpeed: (sessionId: string, speed: SimulationSpeed) => void;
  triggerAction: (
    sessionId: string,
    action: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
  disposeSession: (sessionId: string) => Promise<void>;
  resetEngineForTests: () => Promise<void>;
}

let engineUnsubscribe: (() => void) | null = null;
let activeRetainers = 0;

function syncSnapshot(set: (partial: Partial<SimulationStoreState>) => void): void {
  const engine = getSharedSimulationEngine();
  set({ snapshot: engine.getSnapshot() });
}

function captureError(
  set: (partial: Partial<SimulationStoreState>) => void,
  error: unknown,
): void {
  if (error instanceof SimulationError) {
    set({ lastError: { code: error.code, message: error.message } });
    return;
  }
  set({
    lastError: {
      code: 'UNKNOWN_ERROR',
      message: error instanceof Error ? error.message : String(error),
    },
  });
}

export const useSimulationStore = create<SimulationStoreState>((set, get) => ({
  snapshot: null,
  activeSessionId: null,
  lastError: null,
  subscriberCount: 0,

  initializeEngine: () => {
    const engine = getSharedSimulationEngine();
    set({ snapshot: engine.getSnapshot() });
  },

  retainSubscription: () => {
    const engine = getSharedSimulationEngine();
    activeRetainers += 1;
    if (!engineUnsubscribe) {
      engineUnsubscribe = engine.subscribeSnapshot((snapshot) => {
        set({ snapshot });
      });
    }
    set({ snapshot: engine.getSnapshot(), subscriberCount: activeRetainers });

    let released = false;
    return () => {
      if (released) return;
      released = true;
      activeRetainers = Math.max(0, activeRetainers - 1);
      if (activeRetainers === 0 && engineUnsubscribe) {
        engineUnsubscribe();
        engineUnsubscribe = null;
      }
      set({ subscriberCount: activeRetainers });
    };
  },

  setActiveSessionId: (sessionId) => set({ activeSessionId: sessionId }),

  clearError: () => set({ lastError: null }),

  clearLogs: () => {
    const engine = getSharedSimulationEngine();
    engine.clearLogs();
    syncSnapshot(set);
  },

  checkCompatibility: (deviceId, moduleId) => {
    const engine = getSharedSimulationEngine();
    return engine.checkCompatibility(deviceId, moduleId);
  },

  createSession: async ({ syncWithVfs = true, ...options }) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      const created = await engine.createSession({
        ...options,
        storageAdapter: syncWithVfs ? createVfsStorageBridgeAdapter() : undefined,
      });
      set({
        activeSessionId: created.sessionId,
        snapshot: engine.getSnapshot(),
      });
      return created.sessionId;
    } catch (error) {
      captureError(set, error);
      syncSnapshot(set);
      return null;
    }
  },

  startSession: async (sessionId) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.startSession(sessionId);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  pauseSession: async (sessionId) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.pauseSession(sessionId);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  resumeSession: async (sessionId) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.resumeSession(sessionId);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  stopSession: async (sessionId) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.stopSession(sessionId);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  resetSession: async (sessionId) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.resetSession(sessionId);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  stepSession: (sessionId, deltaMs = 500) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      engine.stepSession(sessionId, deltaMs);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  setSessionSpeed: (sessionId, speed) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      engine.setSessionSpeed(sessionId, speed);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  triggerAction: async (sessionId, action, payload) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.triggerSessionAction(sessionId, action, payload);
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  disposeSession: async (sessionId) => {
    const engine = getSharedSimulationEngine();
    set({ lastError: null });
    try {
      await engine.disposeSession(sessionId);
      const remaining = engine.listSessions();
      const currentActive = get().activeSessionId;
      set({
        activeSessionId:
          currentActive === sessionId ? (remaining[0]?.sessionId ?? null) : currentActive,
      });
    } catch (error) {
      captureError(set, error);
    } finally {
      syncSnapshot(set);
    }
  },

  resetEngineForTests: async () => {
    if (engineUnsubscribe) {
      engineUnsubscribe();
      engineUnsubscribe = null;
    }
    activeRetainers = 0;
    await resetSharedSimulationEngine();
    set({
      snapshot: null,
      activeSessionId: null,
      lastError: null,
      subscriberCount: 0,
    });
  },
}));
