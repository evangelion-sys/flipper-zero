import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { HardwareStudioView } from '@/components/hardware-studio/HardwareStudioView';

vi.mock('@/components/hardware-studio/DynamicHardwareViewer', async () => {
  const mod = await import('@/components/hardware-studio/HardwareModelViewer');
  return { DynamicHardwareViewer: mod.HardwareModelViewer };
});
import { FlipperZeroDevice } from '@/components/devices/zero/FlipperZeroDevice';
import { FlipperOneDevice } from '@/components/devices/one/FlipperOneDevice';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import {
  DEFAULT_LAYER_VISIBILITY,
  useHardwareStudioStore,
} from '@/stores/useHardwareStudioStore';

describe('Phase 3 Hardware Studio UI & Device Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    usePreferencesStore.getState().setReducedMotion(true);
    useDeviceStore.getState().setSelectedDeviceId('flipper-zero');
    useHardwareStudioStore.setState({
      selectedComponentId: null,
      hoveredComponentId: null,
      activePreset: 'iso',
      cameraRequestVersion: 0,
      focusTarget: null,
      autoRotate: false,
      explodedView: false,
      layerVisibility: { ...DEFAULT_LAYER_VISIBILITY },
      educationalMode: true,
      showReferenceGrid: true,
      performanceTier: 'standard',
      customGlbUrl: null,
      customGlbName: null,
      simulatedLoadError: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders HardwareStudioView and switches cleanly between Flipper Zero and Flipper One', () => {
    render(<HardwareStudioView />);

    expect(screen.getByRole('heading', { name: '3D Hardware Studio' })).toBeTruthy();
    expect(screen.getAllByText(/100\.3 × 40\.1 × 25\.6 mm/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/flipperdevices\/flipperzero-3d-models/i).length).toBeGreaterThan(0);
    expect(screen.getByText('18-Pin GPIO Expansion Header')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Flipper One' }));

    expect(useDeviceStore.getState().selectedDeviceId).toBe('flipper-one');
    expect(screen.getAllByText(/155 × 67 × 40 mm/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/flipperdevices\/flipperone-mechanics/i).length).toBeGreaterThan(0);
    expect(screen.getByText('M.2 Key-B Expansion Slot & Module')).toBeTruthy();
  });

  it('controls camera presets, exploded assembly, auto-rotate, reset view, and keyboard shortcuts', () => {
    render(<HardwareStudioView />);

    fireEvent.click(screen.getByRole('button', { name: 'Front' }));
    expect(useHardwareStudioStore.getState().activePreset).toBe('front');

    fireEvent.click(screen.getByRole('button', { name: /Explode View/i }));
    expect(useHardwareStudioStore.getState().explodedView).toBe(true);
    expect(screen.getByRole('button', { name: /Assemble/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Auto-Rotate/i }));
    expect(useHardwareStudioStore.getState().autoRotate).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Reset View/i }));
    expect(useHardwareStudioStore.getState().activePreset).toBe('iso');

    fireEvent.keyDown(window, { key: 'e' });
    expect(useHardwareStudioStore.getState().explodedView).toBe(false);
  });

  it('inspects components, toggles Educational Mode, Focus Camera, Clear Selection, and layers', () => {
    render(<HardwareStudioView />);

    fireEvent.click(screen.getByRole('button', { name: /18-Pin GPIO Expansion Header/i }));

    expect(screen.getByRole('heading', { name: '18-Pin GPIO Expansion Header' })).toBeTruthy();
    expect(screen.getByText('Status: Verified')).toBeTruthy();
    expect(screen.getByText('Educational Inspection')).toBeTruthy();

    // Toggle Educational Inspection off
    fireEvent.click(screen.getByLabelText('Edu Mode'));
    expect(screen.queryByText('Educational Inspection')).toBeNull();

    // Focus Camera increments cameraRequestVersion
    const prevVersion = useHardwareStudioStore.getState().cameraRequestVersion;
    fireEvent.click(screen.getByRole('button', { name: /Focus Camera/i }));
    expect(useHardwareStudioStore.getState().cameraRequestVersion).toBe(prevVersion + 1);

    // Toggle Connectors layer off -> disables connector component selection buttons
    fireEvent.click(screen.getByLabelText(/Connectors & Ports/i));
    expect(useHardwareStudioStore.getState().layerVisibility.connectors).toBe(false);
    const gpioBtn = screen.getByRole('button', { name: /18-Pin GPIO Expansion Header/i });
    expect((gpioBtn as HTMLButtonElement).disabled).toBe(true);

    // Show All restores layers
    fireEvent.click(screen.getByRole('button', { name: /Show All/i }));
    expect(useHardwareStudioStore.getState().layerVisibility.connectors).toBe(true);

    // Clear selection returns empty quick-inspect prompt
    fireEvent.click(screen.getByRole('button', { name: /Clear Selection/i }));
    expect(useHardwareStudioStore.getState().selectedComponentId).toBeNull();
    expect(screen.getByText('Interactive Hardware Exploration')).toBeTruthy();
  });

  it('handles 3D load fallback simulation and clean restoration without breaking the studio', () => {
    render(<HardwareStudioView />);

    fireEvent.click(screen.getByRole('button', { name: /Test Load Fallback/i }));
    expect(screen.getByText('3D Model Load Failure Fallback')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Restore Procedural Hardware Model/i }));
    expect(useHardwareStudioStore.getState().simulatedLoadError).toBe(false);
    expect(screen.queryByText('3D Model Load Failure Fallback')).toBeNull();
  });

  it('exposes 3D Hardware Studio links from Flipper Zero and Flipper One workspaces without corrupting Phase 2 state', () => {
    useDeviceRuntimeStore.getState().powerOnDevice('zero', true);
    useDeviceRuntimeStore.getState().zeroOpenApp('nfc');

    const { unmount } = render(<FlipperZeroDevice />);
    const zeroStudioLink = screen.getByRole('link', { name: /3D Hardware Studio/i });
    expect(zeroStudioLink.getAttribute('href')).toBe('/hardware-studio');
    unmount();

    useDeviceRuntimeStore.getState().powerOnDevice('one', true);
    useDeviceRuntimeStore.getState().oneOpenApp('terminal-preview');
    render(<FlipperOneDevice />);
    const oneStudioLink = screen.getByRole('link', { name: /3D Hardware Studio/i });
    expect(oneStudioLink.getAttribute('href')).toBe('/hardware-studio');

    expect(useDeviceRuntimeStore.getState().zero.activeAppId).toBe('nfc');
    expect(useDeviceRuntimeStore.getState().one.activeAppId).toBe('terminal-preview');
  });
});
