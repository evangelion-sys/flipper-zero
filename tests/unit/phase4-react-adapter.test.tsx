import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import { SimulationControlCenter } from '@/components/simulation/SimulationControlCenter';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';

describe('Phase 4 React Adapter & Simulation Control Center UI', () => {
  beforeEach(async () => {
    await useSimulationStore.getState().resetEngineForTests();
  });

  afterEach(async () => {
    cleanup();
    await useSimulationStore.getState().resetEngineForTests();
  });

  it('cleans up engine snapshot subscriptions on unmount with zero leaked retainers', () => {
    const { unmount } = render(<SimulationControlCenter />);
    expect(useSimulationStore.getState().subscriberCount).toBe(1);
    expect(screen.getByText('Simulation Control Center & Diagnostics')).toBeTruthy();

    unmount();
    expect(useSimulationStore.getState().subscriberCount).toBe(0);
  });

  it('creates, runs, pauses, resumes, steps, resets, and disposes a real simulation session from UI controls', async () => {
    render(<SimulationControlCenter />);

    expect(screen.getByText('No Simulation Sessions Created')).toBeTruthy();

    // Create Button & Display Input Validator session on Flipper Zero
    fireEvent.click(screen.getByRole('button', { name: /Create Session/i }));

    await waitFor(() => {
      expect(screen.getByText(/Input Validator Ready/i)).toBeTruthy();
    });

    // Interactive button trigger updates VirtualButtons and VirtualDisplay
    fireEvent.click(screen.getByRole('button', { name: /Tap OK/i }));
    await waitFor(() => {
      expect(screen.getByText(/Last Input: OK/i)).toBeTruthy();
    });

    // Lifecycle transitions via real engine controls
    fireEvent.click(screen.getByRole('button', { name: /^Start$/i }));
    await waitFor(() => {
      expect(screen.getByTestId('session-lifecycle-state').textContent).toBe('running');
    });

    fireEvent.click(screen.getByRole('button', { name: /^Pause$/i }));
    await waitFor(() => {
      expect(screen.getByTestId('session-lifecycle-state').textContent).toBe('paused');
    });

    fireEvent.click(screen.getByRole('button', { name: /^Resume$/i }));
    await waitFor(() => {
      expect(screen.getByTestId('session-lifecycle-state').textContent).toBe('running');
    });

    fireEvent.click(screen.getByRole('button', { name: /Step \+500ms/i }));
    await waitFor(() => {
      expect(screen.getByText(/Clock 500ms/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Stop$/i }));
    await waitFor(() => {
      expect(screen.getByTestId('session-lifecycle-state').textContent).toBe('stopped');
    });

    fireEvent.click(screen.getByRole('button', { name: /^Reset$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Input Validator Ready/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /^Dispose$/i }));
    await waitFor(() => {
      expect(screen.getByText('No Simulation Sessions Created')).toBeTruthy();
    });
  });

  it('surfaces typed INCOMPATIBLE_CAPABILITY rejection when attempting GPIO module on Flipper One', async () => {
    render(<SimulationControlCenter />);

    fireEvent.click(screen.getByRole('button', { name: /Flipper One/i }));
    fireEvent.change(screen.getByLabelText(/Simulation Module/i), {
      target: { value: 'gpio-logic' },
    });

    expect(screen.getByText(/Incompatible with flipper-one/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Attempt Create \(Test Guard\)/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByText('INCOMPATIBLE_CAPABILITY')).toBeTruthy();
    });
  });

  it('propagates Phase 2 device power transitions into central SimulationEngine diagnostics', async () => {
    const engine = getSharedSimulationEngine();
    const events: string[] = [];
    const unsub = engine.subscribe('*', (evt) => {
      if (evt.type.startsWith('device:')) {
        events.push(evt.type);
      }
    });

    act(() => {
      useDeviceRuntimeStore.getState().powerOffDevice('zero', true);
      useDeviceRuntimeStore.getState().powerOnDevice('zero', true);
      useDeviceRuntimeStore.getState().restartDevice('zero', true);
    });

    expect(events).toEqual(['device:power-off', 'device:power-on', 'device:restart', 'device:power-on']);
    unsub();
  });
});
