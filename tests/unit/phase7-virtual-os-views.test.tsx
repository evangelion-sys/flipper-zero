import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { VirtualOSWorkspace } from '@/components/virtual-os/VirtualOSWorkspace';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import {
  resetSharedVirtualOSKernelForTests,
  useVirtualOSStore,
} from '@/stores/useVirtualOSStore';

describe('Phase 7 Virtual OS Workspace React Views', () => {
  beforeEach(async () => {
    localStorage.clear();
    useFilesystemStore.getState().resetFilesystem();
    useProtocolProgressStore.getState().resetAllProgress();
    resetSharedVirtualOSKernelForTests();
    useVirtualOSStore.getState().resetVirtualOS();
    useVirtualOSStore.getState().setWorkspaceTab('desktop');
    await useSimulationStore.getState().resetEngineForTests();
  });

  afterEach(async () => {
    cleanup();
    resetSharedVirtualOSKernelForTests();
    await useSimulationStore.getState().resetEngineForTests();
  });

  it('mounts VirtualOSWorkspace, creates Flipper One OS + BLE sessions, executes terminal command, and cleans up on unmount', async () => {
    const { unmount } = render(<VirtualOSWorkspace />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(2);
    });

    expect(
      screen.getByRole('heading', { name: 'Virtual Linux Desktop & Network Laboratory' }),
    ).toBeTruthy();

    // Launch Terminal from desktop shortcut / dock
    fireEvent.click(screen.getAllByRole('button', { name: /^Terminal$/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByLabelText('Virtual terminal command input').length).toBeGreaterThan(0);
    });

    const input = screen.getAllByLabelText('Virtual terminal command input')[0];
    fireEvent.change(input, { target: { value: 'uname -a' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

    await waitFor(() => {
      expect(screen.getAllByText(/FlipperLab-SimOS/i).length).toBeGreaterThan(0);
    });

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  }, 15000);

  it('switches to Network Studio, runs Ping to populate Packet Analyzer, and opens Academy challenge validation', async () => {
    render(<VirtualOSWorkspace />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(2);
    });

    fireEvent.click(screen.getByRole('button', { name: /Network Studio & Packets/i }));
    expect(screen.getByText('Synthetic Packet Analyzer')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Ping$/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/PING 10\.10\.0\.20/i).length).toBeGreaterThan(0);
    });

    // Switch to Wireless tab (reusing Phase 5 BLE + Wi-Fi Lab)
    fireEvent.click(screen.getByRole('button', { name: /Wireless \(Wi-Fi \+ BLE\)/i }));
    expect(screen.getAllByText(/FLIPPER-EDU-LAB/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/LabEnvSensor-01/i).length).toBeGreaterThan(0);

    // Switch to Academy tab and inspect curriculum challenge
    fireEvent.click(screen.getByRole('button', { name: /Linux & Network Academy/i }));
    expect(screen.getByText('Verify Multi-Hop Routed WAN Connectivity')).toBeTruthy();
  }, 15000);
});
