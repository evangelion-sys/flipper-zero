import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { DeviceSelectionView } from '@/components/devices/DeviceSelectionView';
import { HardwareModelViewer } from '@/components/hardware-studio/HardwareModelViewer';
import { useDeviceStore } from '@/stores/useDeviceStore';

import { DEFAULT_LAYER_VISIBILITY } from '@/stores/useHardwareStudioStore';

afterEach(() => {
  cleanup();
  useDeviceStore.getState().setSelectedDeviceId('flipper-zero');
});

describe('Phase 1 React Components', () => {
  it('renders DashboardView with product identity and honest empty states', () => {
    render(<DashboardView />);

    expect(screen.getByRole('heading', { name: 'FLIPPER LAB' })).toBeTruthy();
    expect(screen.getByText('HARDWARE. DECODED.')).toBeTruthy();
    expect(screen.getByText('No Saved Experiments Yet')).toBeTruthy();
    expect(screen.getByText('Curriculum Not Started')).toBeTruthy();
  });

  it('allows switching active virtual device in DeviceSelectionView', () => {
    render(<DeviceSelectionView />);

    const selectButtons = screen.getAllByRole('button', { name: /Select Active|Selected/i });
    expect(selectButtons).toHaveLength(2);

    fireEvent.click(selectButtons[1]);
    expect(useDeviceStore.getState().selectedDeviceId).toBe('flipper-one');
  });

  it('renders clean fallback UI in HardwareModelViewer when model loading fails', () => {
    render(
      <HardwareModelViewer
        deviceId="flipper-zero"
        selectedComponentId={null}
        hoveredComponentId={null}
        activePreset="iso"
        cameraRequestVersion={0}
        focusTarget={null}
        autoRotate={false}
        explodedView={false}
        layerVisibility={DEFAULT_LAYER_VISIBILITY}
        customGlbUrl={null}
        customGlbName={null}
        simulatedLoadError
        onSelectComponent={() => {}}
        onHoverComponent={() => {}}
      />,
    );

    expect(screen.getByText('3D Model Load Failure Fallback')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Restore Procedural Hardware Model/i })).toBeTruthy();
  });
});
