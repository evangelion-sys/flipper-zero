'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DeviceId } from '@/types/device';
import { getElectronicsLabMetadata } from '@/core/electronics/metadata';
import type { ElectronicsLabId } from '@/core/electronics/types';
import type { GpioPinState } from '@/core/simulation/types';
import { useSimulationEngine } from '@/hooks/useSimulationEngine';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { useLogicStreamStore } from '@/stores/useLogicStreamStore';

/**
 * Manages a dedicated SimulationSession for one Electronics Studio laboratory.
 * Integrates capability checks, clean lifecycle disposal, VirtualGPIO synchronization,
 * progress tracking, and live logic analyzer streaming.
 */
export function useElectronicsLabSession<TState extends Record<string, unknown>>(
  labId: ElectronicsLabId,
) {
  const labMeta = getElectronicsLabMetadata(labId);
  const globalDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setGlobalDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);

  const {
    snapshot,
    lastError,
    clearError,
    checkCompatibility,
    createSession,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resetSession,
    triggerAction,
    disposeSession,
  } = useSimulationEngine();

  const hydrateProgress = useProtocolProgressStore((state) => state.hydrateProgress);
  const recordExperiment = useProtocolProgressStore((state) => state.recordExperiment);
  const retainStream = useLogicStreamStore((state) => state.retainStream);

  const [deviceId, setDeviceId] = useState<DeviceId>(globalDeviceId);
  const [seed, setSeed] = useState<number>(1337);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const activeSessionRef = useRef<string | null>(null);

  useEffect(() => {
    hydrateProgress();
  }, [hydrateProgress]);

  useEffect(() => {
    const release = retainStream();
    return () => {
      release();
    };
  }, [retainStream]);

  const compatibility = snapshot
    ? checkCompatibility(deviceId, labMeta.moduleId)
    : null;

  const sessionSnapshot =
    (sessionId ? snapshot?.sessions.find((s) => s.sessionId === sessionId) : null) ?? null;

  const moduleState = (sessionSnapshot?.moduleState as TState | undefined) ?? null;

  const gpioPins: Record<string, GpioPinState> = useMemo(
    () => sessionSnapshot?.peripherals.gpio.pins ?? {},
    [sessionSnapshot?.peripherals.gpio.pins],
  );

  const ensureSession = useCallback(
    async (targetDevice: DeviceId, targetSeed: number) => {
      if (activeSessionRef.current) {
        await disposeSession(activeSessionRef.current);
        activeSessionRef.current = null;
        setSessionId(null);
      }

      const compat = checkCompatibility(targetDevice, labMeta.moduleId);
      if (!compat.compatible) {
        return null;
      }

      const createdId = await createSession({
        deviceId: targetDevice,
        moduleId: labMeta.moduleId,
        seed: targetSeed,
        syncWithVfs: false,
      });
      if (createdId) {
        activeSessionRef.current = createdId;
        setSessionId(createdId);
      }
      return createdId;
    },
    [checkCompatibility, createSession, disposeSession, labMeta.moduleId, setSessionId],
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const createdId = await ensureSession(deviceId, seed);
      if (cancelled && createdId) {
        await disposeSession(createdId);
      }
    })();

    return () => {
      cancelled = true;
      if (activeSessionRef.current) {
        const toDispose = activeSessionRef.current;
        activeSessionRef.current = null;
        void disposeSession(toDispose);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId, labMeta.moduleId]);

  const selectDevice = useCallback(
    (nextDevice: DeviceId) => {
      clearError();
      setDeviceId(nextDevice);
      setGlobalDeviceId(nextDevice);
    },
    [clearError, setDeviceId, setGlobalDeviceId],
  );

  const runAction = useCallback(
    async (
      action: string,
      payload?: Record<string, unknown>,
      historySummary?: string,
    ) => {
      if (!activeSessionRef.current) return;
      await triggerAction(activeSessionRef.current, action, payload);
      if (historySummary) {
        recordExperiment({
          labId,
          deviceId,
          seed,
          actionSummary: historySummary,
          configSnapshot: payload ?? {},
        });
      }
    },
    [deviceId, labId, recordExperiment, seed, triggerAction],
  );

  const handleStart = useCallback(async () => {
    if (!activeSessionRef.current) return;
    await startSession(activeSessionRef.current);
    recordExperiment({
      labId,
      deviceId,
      seed,
      actionSummary: `Started ${labMeta.shortTitle}`,
      configSnapshot: {},
    });
  }, [deviceId, labId, labMeta.shortTitle, recordExperiment, seed, startSession]);

  const handlePause = useCallback(async () => {
    if (!activeSessionRef.current) return;
    await pauseSession(activeSessionRef.current);
  }, [pauseSession]);

  const handleResume = useCallback(async () => {
    if (!activeSessionRef.current) return;
    await resumeSession(activeSessionRef.current);
  }, [resumeSession]);

  const handleStop = useCallback(async () => {
    if (!activeSessionRef.current) return;
    await stopSession(activeSessionRef.current);
  }, [stopSession]);

  const handleReset = useCallback(async () => {
    if (!activeSessionRef.current) return;
    await resetSession(activeSessionRef.current);
    recordExperiment({
      labId,
      deviceId,
      seed,
      actionSummary: `Reset ${labMeta.shortTitle}`,
      configSnapshot: { seed },
    });
  }, [deviceId, labId, labMeta.shortTitle, recordExperiment, resetSession, seed]);

  const handleRepeatWithSeed = useCallback(
    async (nextSeed: number) => {
      setSeed(nextSeed);
      await ensureSession(deviceId, nextSeed);
    },
    [deviceId, ensureSession, setSeed],
  );

  const logChallengeValidation = useCallback(
    (challengeId: string, passed: boolean, summary: string) => {
      recordExperiment({
        labId,
        deviceId,
        seed,
        actionSummary: `Challenge ${challengeId}: ${passed ? 'PASSED' : 'NOT YET'} — ${summary}`,
        configSnapshot: { challengeId, passed },
      });
    },
    [deviceId, labId, recordExperiment, seed],
  );

  const recentLogs = snapshot?.recentLogs;
  const sessionLogs = useMemo(
    () =>
      (recentLogs ?? []).filter(
        (entry) => !sessionId || entry.sessionId === sessionId || entry.deviceId === deviceId,
      ),
    [deviceId, recentLogs, sessionId],
  );

  return {
    labMeta,
    deviceId,
    seed,
    setSeed,
    selectDevice,
    compatibility,
    sessionSnapshot,
    moduleState,
    gpioPins,
    sessionLogs,
    lastError,
    clearError,
    runAction,
    handleStart,
    handlePause,
    handleResume,
    handleStop,
    handleReset,
    handleRepeatWithSeed,
    logChallengeValidation,
  };
}
