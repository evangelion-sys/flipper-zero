import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import WorkbenchLabView from '@/components/electronics/labs/WorkbenchLabView';
import GpioStudioView from '@/components/electronics/labs/GpioStudioView';
import UartLabView from '@/components/electronics/labs/UartLabView';
import SpiLabView from '@/components/electronics/labs/SpiLabView';
import I2cLabView from '@/components/electronics/labs/I2cLabView';
import UsbLabView from '@/components/electronics/labs/UsbLabView';
import LogicAnalyzerLabView from '@/components/electronics/labs/LogicAnalyzerLabView';
import { getSharedSimulationEngine } from '@/core/simulation/adapters/ReactIntegration';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useProtocolProgressStore } from '@/stores/useProtocolProgressStore';
import { useSimulationStore } from '@/stores/useSimulationStore';
import { useLogicStreamStore } from '@/stores/useLogicStreamStore';

describe('Phase 6 Electronics Studio React Views', () => {
  beforeEach(async () => {
    localStorage.clear();
    useDeviceStore.getState().setSelectedDeviceId('flipper-zero');
    useProtocolProgressStore.getState().resetAllProgress();
    useLogicStreamStore.getState().clearBuffer();
    await useSimulationStore.getState().resetEngineForTests();
  });

  afterEach(async () => {
    cleanup();
    await useSimulationStore.getState().resetEngineForTests();
  });

  it('mounts WorkbenchLabView with active session, toggles starter circuit, and cleans up on unmount', async () => {
    const { unmount } = render(<WorkbenchLabView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    expect(screen.getByText('Electronics Workbench')).toBeTruthy();
    const buttonStarter = screen.getByRole('button', { name: /2\. Button \+ LED/i });
    fireEvent.click(buttonStarter);

    await waitFor(() => {
      expect(screen.getByText(/Starter 2: Push-Button Controlled LED/i)).toBeTruthy();
    });

    unmount();
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(0);
    });
  });

  it('mounts GpioStudioView, rejects Flipper One GPIO cleanly, and allows switching back to Flipper Zero', async () => {
    render(<GpioStudioView />);

    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });

    // Switch target to Flipper One -> unsupported banner appears cleanly
    fireEvent.click(screen.getByRole('button', { name: /Flipper One/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Flipper One Does Not Support GPIO Studio/i),
      ).toBeTruthy();
    });

    // Switch back to Flipper Zero
    fireEvent.click(screen.getByRole('button', { name: /Switch to Flipper Zero/i }));
    await waitFor(() => {
      expect(getSharedSimulationEngine().listSessions().length).toBe(1);
    });
  });

  it('mounts UART, SPI, I2C, USB, and Logic Analyzer views and triggers real simulation actions', async () => {
    // 1. UART
    const uartRender = render(<UartLabView />);
    await waitFor(() => expect(getSharedSimulationEngine().listSessions().length).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: /Transmit UART Frame/i }));
    await waitFor(() => expect(screen.getAllByText(/FLIPPER/i).length).toBeGreaterThan(0));
    uartRender.unmount();

    // 2. SPI
    const spiRender = render(<SpiLabView />);
    await waitFor(() => expect(getSharedSimulationEngine().listSessions().length).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: /Execute SPI Burst/i }));
    await waitFor(() => expect(screen.getByText(/SPI Mode 0/i)).toBeTruthy());
    spiRender.unmount();

    // 3. I2C
    const i2cRender = render(<I2cLabView />);
    await waitFor(() => expect(getSharedSimulationEngine().listSessions().length).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: /Scan Virtual I²C Bus/i }));
    await waitFor(() => expect(screen.getAllByText(/ACKed/i).length).toBeGreaterThanOrEqual(1));
    i2cRender.unmount();

    // 4. USB
    const usbRender = render(<UsbLabView />);
    await waitFor(() => expect(getSharedSimulationEngine().listSessions().length).toBe(1));
    fireEvent.click(screen.getAllByRole('button', { name: /Simulate Full Enumeration/i })[0]);
    await waitFor(() => expect(screen.getAllByText(/CONFIGURED/i).length).toBeGreaterThan(0));
    usbRender.unmount();

    // 5. Logic Analyzer
    const laRender = render(<LogicAnalyzerLabView />);
    await waitFor(() => expect(getSharedSimulationEngine().listSessions().length).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: /Capture Synthetic UART/i }));
    await waitFor(() => expect(screen.getByText(/Algorithmic Protocol Decoder Output/i)).toBeTruthy());
    laRender.unmount();
  }, 15000);
});
