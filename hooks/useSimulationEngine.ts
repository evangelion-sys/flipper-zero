'use client';

import { useEffect } from 'react';
import { useSimulationStore } from '@/stores/useSimulationStore';

/**
 * Connects a React UI component to the shared SimulationEngine with automatic
 * reference-counted subscription cleanup on unmount.
 */
export function useSimulationEngine() {
  const retainSubscription = useSimulationStore((state) => state.retainSubscription);
  const snapshot = useSimulationStore((state) => state.snapshot);
  const activeSessionId = useSimulationStore((state) => state.activeSessionId);
  const lastError = useSimulationStore((state) => state.lastError);
  const subscriberCount = useSimulationStore((state) => state.subscriberCount);

  const setActiveSessionId = useSimulationStore((state) => state.setActiveSessionId);
  const clearError = useSimulationStore((state) => state.clearError);
  const clearLogs = useSimulationStore((state) => state.clearLogs);
  const checkCompatibility = useSimulationStore((state) => state.checkCompatibility);
  const createSession = useSimulationStore((state) => state.createSession);
  const startSession = useSimulationStore((state) => state.startSession);
  const pauseSession = useSimulationStore((state) => state.pauseSession);
  const resumeSession = useSimulationStore((state) => state.resumeSession);
  const stopSession = useSimulationStore((state) => state.stopSession);
  const resetSession = useSimulationStore((state) => state.resetSession);
  const stepSession = useSimulationStore((state) => state.stepSession);
  const setSessionSpeed = useSimulationStore((state) => state.setSessionSpeed);
  const triggerAction = useSimulationStore((state) => state.triggerAction);
  const disposeSession = useSimulationStore((state) => state.disposeSession);

  useEffect(() => {
    const release = retainSubscription();
    return () => {
      release();
    };
  }, [retainSubscription]);

  const activeSession =
    snapshot?.sessions.find((s) => s.sessionId === activeSessionId) ??
    snapshot?.sessions[0] ??
    null;

  return {
    snapshot,
    activeSession,
    activeSessionId: activeSession?.sessionId ?? null,
    lastError,
    subscriberCount,
    setActiveSessionId,
    clearError,
    clearLogs,
    checkCompatibility,
    createSession,
    startSession,
    pauseSession,
    resumeSession,
    stopSession,
    resetSession,
    stepSession,
    setSessionSpeed,
    triggerAction,
    disposeSession,
  };
}
