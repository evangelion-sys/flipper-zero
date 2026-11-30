import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { ProtocolLabDirectoryView } from '@/components/protocol-labs/ProtocolLabDirectoryView';
import { SubGhzLabView } from '@/components/protocol-labs/labs/SubGhzLabView';
import { NfcLabView } from '@/components/protocol-labs/labs/NfcLabView';
import { RfidLabView } from '@/components/protocol-labs/labs/RfidLabView';
import { InfraredLabView } from '@/components/protocol-labs/labs/InfraredLabView';
import { IButtonLabView } from '@/components/protocol-labs/labs/IButtonLabView';
import { BleLabView } from '@/components/protocol-labs/labs/BleLabView';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { useSimulationStore } from '@/stores/useSimulationStore';

describe('Phase 5 Protocol Lab React Views', () => {
  beforeEach(async () => {
    localStorage.clear();
    useDeviceStore.getState().setSelectedDeviceId('flipper-zero');
    useProtocolProgressStore.getState().resetAllProgress();
    await useSimulationStore.getState().resetEngineForTests();
  });

  afterEach(async () => {
    cleanup();
    await useSimulationStore.getState().resetEngineForTests();
  });

  it('renders ProtocolLabDirectoryView with all 6 labs and device compatibility awareness', () => {
    render(<ProtocolLabDirectoryView />);

    expect(screen.getByText('Protocol Education Laboratories')).toBeTruthy();
    expect(screen.getByText('Sub-GHz Signal Laboratory')).toBeTruthy();
    expect(screen.getByText('NFC Laboratory')).toBeTruthy();
    expect(screen.getByText('125 kHz RFID Laboratory')).toBeTruthy();
    expect(screen.getByText('Infrared Laboratory')).toBeTruthy();
    expect(screen.getByText('iButton / 1-Wire Laboratory')).toBeTruthy();
    expect(screen.getByText('Bluetooth Low Energy Laboratory')).toBeTruthy();

    // Switch to Flipper One in directory -> shows Missing Cap on 5 Zero-only labs, Compatible on BLE
    fireEvent.click(screen.getByRole('button', { name: 'Flipper One' }));
    expect(screen.getAllByText(/Missing Cap/i)).toHaveLength(5);
    expect(screen.getAllByText(/Flipper One Compatible/i)).toHaveLength(1);
  });

  it('mounts SubGhzLabView with an active SimulationSession, runs synthesis, and disposes cleanly', async () => {
    const { unmount } = render(<SubGhzLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    const genBtn = await screen.findByRole('button', { name: /Generate Signal/i });
    fireEvent.click(genBtn);

    await waitFor(() => {
      expect(screen.getByText(/433\.92 MHz · ASK \/ OOK Synthetic Waveform/i)).toBeTruthy();
      expect(screen.getByText(/Signals Generated/i)).toBeTruthy();
    });

    // Unmount disposes the session cleanly
    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });

  it('mounts NfcLabView, detects a virtual tag, and updates UI from engine state', async () => {
    const { unmount } = render(<NfcLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Simulate Tag Detection/i }));

    await waitFor(() => {
      expect(screen.getByText(/Tag Detected/i)).toBeTruthy();
    });

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });

  it('mounts RfidLabView, scans a 125 kHz virtual transponder, and disposes cleanly', async () => {
    const { unmount } = render(<RfidLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Simulate Reader Scan/i }));

    await waitFor(() => {
      expect(screen.getByText(/125 kHz Manchester Bit-Cell Timing/i)).toBeTruthy();
      expect(screen.getByText(/DECODED ·/i)).toBeTruthy();
    });

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });

  it('mounts InfraredLabView, decodes frame timing, and toggles mobile inspector cleanly', async () => {
    const { unmount } = render(<InfraredLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Generate & Decode Frame/i }));

    await waitFor(() => {
      expect(screen.getByText(/NEC_EDU Modulated Envelope \(38 kHz Carrier\)/i)).toBeTruthy();
      expect(screen.getByText(/Synthetic IR Decoder Result/i)).toBeTruthy();
    });

    // Mobile inspector toggle button exists
    const mobileToggle = screen.getByRole('button', { name: /Protocol Inspector & Device Info/i });
    fireEvent.click(mobileToggle);

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });

  it('mounts IButtonLabView, runs Reset & Presence probe, and disposes cleanly', async () => {
    const { unmount } = render(<IButtonLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Run Reset & Presence Probe/i }));

    await waitFor(() => {
      expect(screen.getByText(/1-Wire Open-Drain Reset & Presence Pulse Timing/i)).toBeTruthy();
      expect(screen.getByText(/PRESENCE DETECTED/i)).toBeTruthy();
    });

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });

  it('mounts BleLabView, scans and connects to virtual peripheral, and disposes cleanly', async () => {
    const { unmount } = render(<BleLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Scan Virtual Advertising/i }));
    fireEvent.click(screen.getByRole('button', { name: /Connect Virtual Peripheral/i }));

    await waitFor(() => {
      expect(screen.getByText(/GATT CONNECTED/i)).toBeTruthy();
      expect(screen.getByText(/GATT Explorer ·/i)).toBeTruthy();
    });

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });
});
