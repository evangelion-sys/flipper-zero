'use client';

import { create } from 'zustand';
import { DeviceId } from '@/types/device';
import {
  CameraPresetId,
  ModelLayerId,
  Vector3Tuple,
} from '@/core/hardware-studio/types';
import { getComponentById } from '@/core/hardware-studio';
import { PerformanceTier } from '@/components/hardware-studio/viewerTypes';

export const DEFAULT_LAYER_VISIBILITY: Record<ModelLayerId, boolean> = {
  'exterior-case': true,
  display: true,
  buttons: true,
  connectors: true,
  'expansion-hardware': true,
  mainboard: true,
  'internal-assembly': true,
};

export interface HardwareStudioState {
  selectedComponentId: string | null;
  hoveredComponentId: string | null;
  activePreset: CameraPresetId;
  cameraRequestVersion: number;
  focusTarget: { position: Vector3Tuple; distance: number } | null;
  autoRotate: boolean;
  explodedView: boolean;
  layerVisibility: Record<ModelLayerId, boolean>;
  educationalMode: boolean;
  showReferenceGrid: boolean;
  performanceTier: PerformanceTier;
  customGlbUrl: string | null;
  customGlbName: string | null;
  simulatedLoadError: boolean;

  selectComponent: (deviceId: DeviceId, componentId: string | null, focusCamera?: boolean) => void;
  setHoveredComponent: (componentId: string | null) => void;
  focusSelectedComponent: (deviceId: DeviceId) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  resetCamera: () => void;
  toggleAutoRotate: () => void;
  setAutoRotate: (enabled: boolean) => void;
  toggleExplodedView: () => void;
  setExplodedView: (enabled: boolean) => void;
  toggleLayerVisibility: (layerId: ModelLayerId) => void;
  resetLayers: () => void;
  setEducationalMode: (enabled: boolean) => void;
  setShowReferenceGrid: (show: boolean) => void;
  setPerformanceTier: (tier: PerformanceTier) => void;
  loadCustomGlb: (url: string, name: string) => void;
  clearCustomGlb: () => void;
  setSimulatedLoadError: (failed: boolean) => void;
  clearOnDeviceChange: () => void;
}

export const useHardwareStudioStore = create<HardwareStudioState>((set, get) => ({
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

  selectComponent: (deviceId, componentId, focusCamera = false) => {
    const meta = getComponentById(deviceId, componentId);
    set((state) => ({
      selectedComponentId: componentId,
      focusTarget:
        focusCamera && meta
          ? { position: meta.focusPosition, distance: meta.focusDistance }
          : focusCamera
            ? null
            : state.focusTarget,
      cameraRequestVersion:
        focusCamera && meta ? state.cameraRequestVersion + 1 : state.cameraRequestVersion,
    }));
  },

  setHoveredComponent: (hoveredComponentId) => set({ hoveredComponentId }),

  focusSelectedComponent: (deviceId) => {
    const { selectedComponentId } = get();
    const meta = getComponentById(deviceId, selectedComponentId);
    if (!meta) return;
    set((state) => ({
      focusTarget: { position: meta.focusPosition, distance: meta.focusDistance },
      cameraRequestVersion: state.cameraRequestVersion + 1,
    }));
  },

  setCameraPreset: (activePreset) =>
    set((state) => ({
      activePreset,
      focusTarget: null,
      cameraRequestVersion: state.cameraRequestVersion + 1,
    })),

  resetCamera: () =>
    set((state) => ({
      activePreset: 'iso',
      focusTarget: null,
      cameraRequestVersion: state.cameraRequestVersion + 1,
    })),

  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  setAutoRotate: (autoRotate) => set({ autoRotate }),

  toggleExplodedView: () => set((state) => ({ explodedView: !state.explodedView })),
  setExplodedView: (explodedView) => set({ explodedView }),

  toggleLayerVisibility: (layerId) =>
    set((state) => ({
      layerVisibility: {
        ...state.layerVisibility,
        [layerId]: !state.layerVisibility[layerId],
      },
    })),

  resetLayers: () => set({ layerVisibility: { ...DEFAULT_LAYER_VISIBILITY } }),

  setEducationalMode: (educationalMode) => set({ educationalMode }),
  setShowReferenceGrid: (showReferenceGrid) => set({ showReferenceGrid }),
  setPerformanceTier: (performanceTier) => set({ performanceTier }),

  loadCustomGlb: (customGlbUrl, customGlbName) =>
    set({
      customGlbUrl,
      customGlbName,
      simulatedLoadError: false,
      explodedView: false,
      selectedComponentId: null,
      hoveredComponentId: null,
    }),

  clearCustomGlb: () =>
    set({
      customGlbUrl: null,
      customGlbName: null,
      simulatedLoadError: false,
    }),

  setSimulatedLoadError: (simulatedLoadError) => set({ simulatedLoadError }),

  clearOnDeviceChange: () =>
    set((state) => ({
      selectedComponentId: null,
      hoveredComponentId: null,
      activePreset: 'iso',
      focusTarget: null,
      explodedView: false,
      simulatedLoadError: false,
      cameraRequestVersion: state.cameraRequestVersion + 1,
    })),
}));
