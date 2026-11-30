'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { BleLabState } from '@/core/simulation/modules/protocols/BleLabModule';
import { useSimulationEngine } from '@/hooks/useSimulationEngine';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import {
  getSharedVirtualOSKernel,
  useVirtualOSStore,
} from '@/stores/useVirtualOSStore';

export function useVirtualOSSession() {
  const {
    snapshot,
    lastError,
    createSession,
    startSession,
    pauseSession,
    resumeSession,
    resetSession,
    triggerAction,
    disposeSession,
  } = useSimulationEngine();

  const hydrateVirtualOS = useVirtualOSStore((s) => s.hydrateVirtualOS);
  const sampleTelemetry = useVirtualOSStore((s) => s.sampleTelemetry);
  const resetVirtualOS = useVirtualOSStore((s) => s.resetVirtualOS);
  const hydrateProgress = useProtocolProgressStore((s) => s.hydrateProgress);

  const [osSessionId, setOsSessionId] = useState<string | null>(null);
  const [bleSessionId, setBleSessionId] = useState<string | null>(null);
  const osSessionRef = useRef<string | null>(null);
  const bleSessionRef = useRef<string | null>(null);

  useEffect(() => {
    hydrateVirtualOS();
    hydrateProgress();

    let cancelled = false;
    const kernel = getSharedVirtualOSKernel();

    void (async () => {
      const createdOsId = await createSession({
        deviceId: 'flipper-one',
        moduleId: 'virtual-os-network',
        seed: 7001,
        syncWithVfs: true,
      });
      if (cancelled) {
        if (createdOsId) await disposeSession(createdOsId);
        return;
      }
      if (createdOsId) {
        osSessionRef.current = createdOsId;
        setOsSessionId(createdOsId);
        await startSession(createdOsId);

        kernel.attachSimulationEmitter(createdOsId, (type, payload) => {
          void triggerAction(createdOsId, 'relay-event', {
            eventType: type,
            eventPayload: payload as unknown as Record<string, unknown>,
          });
        });
      }

      const createdBleId = await createSession({
        deviceId: 'flipper-one',
        moduleId: 'protocol-ble',
        seed: 7002,
      });
      if (cancelled) {
        if (createdBleId) await disposeSession(createdBleId);
        return;
      }
      if (createdBleId) {
        bleSessionRef.current = createdBleId;
        setBleSessionId(createdBleId);
      }
    })();

    const tickTimer = setInterval(() => {
      sampleTelemetry();
    }, 2000);

    return () => {
      cancelled = true;
      clearInterval(tickTimer);
      kernel.attachSimulationEmitter('virtual-os-local', null);
      if (osSessionRef.current) {
        const id = osSessionRef.current;
        osSessionRef.current = null;
        void disposeSession(id);
      }
      if (bleSessionRef.current) {
        const id = bleSessionRef.current;
        bleSessionRef.current = null;
        void disposeSession(id);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const osSessionSnapshot =
    (osSessionId
      ? snapshot?.sessions.find((s) => s.sessionId === osSessionId)
      : null) ?? null;

  const bleSessionSnapshot =
    (bleSessionId
      ? snapshot?.sessions.find((s) => s.sessionId === bleSessionId)
      : null) ?? null;

  const bleState = (bleSessionSnapshot?.moduleState as BleLabState | undefined) ?? null;

  const triggerBleAction = useCallback(
    async (action: string, payload?: Record<string, unknown>) => {
      if (!bleSessionRef.current) return;
      await triggerAction(bleSessionRef.current, action, payload);
    },
    [triggerAction],
  );

  const handleEngineControl = useCallback(
    async (op: 'start' | 'pause' | 'resume' | 'reset') => {
      if (!osSessionRef.current) return;
      if (op === 'start') await startSession(osSessionRef.current);
      else if (op === 'pause') await pauseSession(osSessionRef.current);
      else if (op === 'resume') await resumeSession(osSessionRef.current);
      else if (op === 'reset') {
        await resetSession(osSessionRef.current);
        resetVirtualOS();
      }
    },
    [pauseSession, resetSession, resetVirtualOS, resumeSession, startSession],
  );

  return {
    osSessionSnapshot,
    bleState,
    lastError,
    triggerBleAction,
    handleEngineControl,
  };
}
