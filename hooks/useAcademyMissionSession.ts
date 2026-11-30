'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DeviceId } from '@/types/device';
import type { SimulationSession } from '@/core/simulation/core/SimulationSession';
import {
  createVfsStorageBridgeAdapter,
  getSharedSimulationEngine,
} from '@/core/simulation/adapters/ReactIntegration';
import {
  getSharedVirtualOSKernel,
  useVirtualOSStore,
} from '@/stores/useVirtualOSStore';
import type { MissionRuntimeContext } from '@/core/academy/types';

export interface ActiveMissionRuntimeOptions {
  targetKind: 'simulation-module' | 'virtual-os';
  moduleId?: string;
  deviceId: DeviceId;
  seed?: number;
  onInitialize?: (ctx: MissionRuntimeContext) => void | Promise<void>;
}

export function useAcademyMissionSession(options: ActiveMissionRuntimeOptions) {
  const { targetKind, moduleId, deviceId, seed = 202608 } = options;
  const onInitializeRef = useRef(options.onInitialize);
  useEffect(() => {
    onInitializeRef.current = options.onInitialize;
  }, [options.onInitialize]);

  const sessionRef = useRef<SimulationSession | null>(null);
  const [moduleState, setModuleState] = useState<Record<string, unknown>>({});
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [tickRevision, setTickRevision] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const osRevision = useVirtualOSStore((s) => s.revision);

  const syncFromSession = useCallback(() => {
    if (sessionRef.current) {
      const next = sessionRef.current.getSnapshot().moduleState ?? {};
      setModuleState({ ...next });
    }
    setTickRevision((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const kernel = getSharedVirtualOSKernel();
    let createdSession: SimulationSession | null = null;
    let unsubscribeEvents: (() => void) | null = null;

    if (targetKind === 'simulation-module' && moduleId) {
      const engine = getSharedSimulationEngine();
      void (async () => {
        try {
          const snapshot = await engine.createSession({
            deviceId,
            moduleId,
            seed,
            mode: 'interactive',
            storageAdapter: createVfsStorageBridgeAdapter(),
          });
          await engine.startSession(snapshot.sessionId);
          const session = engine.getSession(snapshot.sessionId);

          if (!active) {
            await engine.disposeSession(session.sessionId);
            return;
          }

          createdSession = session;
          sessionRef.current = session;
          setSessionId(session.sessionId);

          if (onInitializeRef.current) {
            await onInitializeRef.current({ session, kernel });
          }

          if (!active) return;

          const initial = session.getSnapshot().moduleState ?? {};
          setModuleState({ ...initial });
          setTickRevision((n) => n + 1);
          setErrorMessage(null);

          unsubscribeEvents = engine.subscribe('*', (evt) => {
            if (!active || !createdSession) return;
            if (evt.sessionId && evt.sessionId !== createdSession.sessionId) return;
            const next = createdSession.getSnapshot().moduleState ?? {};
            setModuleState({ ...next });
            setTickRevision((n) => n + 1);
          });
        } catch (err) {
          if (active) {
            setErrorMessage(
              err instanceof Error ? err.message : 'Unable to start simulation session.',
            );
          }
        }
      })();
    } else if (targetKind === 'virtual-os') {
      void (async () => {
        useVirtualOSStore.getState().hydrateVirtualOS();
        if (onInitializeRef.current) {
          await onInitializeRef.current({ session: null, kernel });
        }
        if (!active) return;
        useVirtualOSStore.setState((s) => ({ revision: s.revision + 1 }));
        setErrorMessage(null);
      })();
    }

    return () => {
      active = false;
      unsubscribeEvents?.();
      if (createdSession) {
        const engine = getSharedSimulationEngine();
        void engine.disposeSession(createdSession.sessionId);
      }
      sessionRef.current = null;
      setSessionId(null);
    };
  }, [targetKind, moduleId, deviceId, seed]);

  const triggerModuleAction = useCallback(
    (action: string, payload?: Record<string, unknown>) => {
      const session = sessionRef.current;
      if (!session) return;
      void (async () => {
        try {
          setErrorMessage(null);
          await session.triggerAction(action, payload);
          syncFromSession();
        } catch (err) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Action rejected by simulation bounds.',
          );
        }
      })();
    },
    [syncFromSession],
  );

  const resetRuntime = useCallback(() => {
    const kernel = getSharedVirtualOSKernel();
    void (async () => {
      try {
        if (onInitializeRef.current) {
          await onInitializeRef.current({ session: sessionRef.current, kernel });
        }
        if (targetKind === 'virtual-os') {
          useVirtualOSStore.setState((s) => ({ revision: s.revision + 1 }));
        }
        syncFromSession();
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to reset simulation runtime.',
        );
      }
    })();
  }, [syncFromSession, targetKind]);

  const getRuntimeContext = useCallback((): MissionRuntimeContext => {
    return {
      session: sessionRef.current,
      kernel: getSharedVirtualOSKernel(),
    };
  }, []);

  return {
    sessionId,
    moduleState,
    osRevision,
    tickRevision,
    errorMessage,
    clearError: () => setErrorMessage(null),
    triggerModuleAction,
    resetRuntime,
    getRuntimeContext,
  };
}
