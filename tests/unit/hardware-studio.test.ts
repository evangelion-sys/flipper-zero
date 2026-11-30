import { describe, it, expect, beforeEach } from 'vitest';
import {
  FLIPPER_ZERO_COMPONENTS,
  FLIPPER_ZERO_PROVENANCE,
} from '@/core/hardware-studio/flipperZeroComponents';
import {
  FLIPPER_ONE_COMPONENTS,
  FLIPPER_ONE_PROVENANCE,
} from '@/core/hardware-studio/flipperOneComponents';
import {
  getCameraPresetById,
  getCameraPresetsForDevice,
  getComponentById,
  getComponentsForDevice,
  getHardwareModelProvenance,
  getSupportedLayersForDevice,
} from '@/core/hardware-studio';
import {
  HardwareComponentMetaSchema,
  HardwareModelProvenanceSchema,
} from '@/core/hardware-studio/types';
import { useHardwareStudioStore, DEFAULT_LAYER_VISIBILITY } from '@/stores/useHardwareStudioStore';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';

describe('Phase 3 Hardware Studio Provenance, Metadata & Store', () => {
  beforeEach(() => {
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

  it('validates Flipper Zero and Flipper One provenance and dimensions against schemas', () => {
    expect(() => HardwareModelProvenanceSchema.parse(FLIPPER_ZERO_PROVENANCE)).not.toThrow();
    expect(() => HardwareModelProvenanceSchema.parse(FLIPPER_ONE_PROVENANCE)).not.toThrow();

    expect(FLIPPER_ZERO_PROVENANCE.dimensionsMm).toEqual({
      width: 100.3,
      height: 40.1,
      depth: 25.6,
    });
    expect(FLIPPER_ONE_PROVENANCE.dimensionsMm).toEqual({
      width: 155,
      height: 67,
      depth: 40,
    });

    expect(FLIPPER_ZERO_PROVENANCE.modelClassification).toBe('approximate-procedural-model');
    expect(FLIPPER_ONE_PROVENANCE.modelClassification).toBe('approximate-procedural-model');
    expect(FLIPPER_ZERO_PROVENANCE.sourceRepositories[0].license).toContain('GPL-3.0');
    expect(FLIPPER_ONE_PROVENANCE.sourceRepositories[0].license).toContain('CERN-OHL-P-2.0');
  });

  it('validates component registries and distinguishes conceptual vs verified hardware metadata', () => {
    expect(FLIPPER_ZERO_COMPONENTS.length).toBe(12);
    expect(FLIPPER_ONE_COMPONENTS.length).toBe(10);

    for (const comp of [...FLIPPER_ZERO_COMPONENTS, ...FLIPPER_ONE_COMPONENTS]) {
      expect(() => HardwareComponentMetaSchema.parse(comp)).not.toThrow();
      expect(comp.focusDistance).toBeGreaterThan(0);
    }

    const zeroPcb = getComponentById('flipper-zero', 'fz-conceptual-pcb');
    const oneM2 = getComponentById('flipper-one', 'fo-m2-bay');
    const oneSoc = getComponentById('flipper-one', 'fo-conceptual-soc-pcb');

    expect(zeroPcb?.verificationStatus).toBe('conceptual');
    expect(oneM2?.verificationStatus).toBe('verified');
    expect(oneSoc?.verificationStatus).toBe('conceptual');
    expect(getHardwareModelProvenance('flipper-one').dimensionsMm.width).toBeGreaterThan(
      getHardwareModelProvenance('flipper-zero').dimensionsMm.width,
    );
  });

  it('provides distinct supported layers and camera presets per device model', () => {
    const zeroLayerIds = getSupportedLayersForDevice('flipper-zero').map((l) => l.id);
    const oneLayerIds = getSupportedLayersForDevice('flipper-one').map((l) => l.id);

    expect(zeroLayerIds).toContain('internal-assembly');
    expect(zeroLayerIds).not.toContain('expansion-hardware');

    expect(oneLayerIds).toContain('expansion-hardware');
    expect(oneLayerIds).not.toContain('internal-assembly');

    const zeroPresets = getCameraPresetsForDevice('flipper-zero');
    const onePresets = getCameraPresetsForDevice('flipper-one');
    expect(zeroPresets.map((p) => p.id)).toEqual([
      'front',
      'back',
      'left',
      'right',
      'top',
      'bottom',
      'iso',
    ]);
    expect(getCameraPresetById('flipper-one', 'front').position[2]).toBeGreaterThan(
      getCameraPresetById('flipper-zero', 'front').position[2],
    );
    expect(getComponentsForDevice('flipper-zero')[0].deviceProfile).toBe('flipper-zero');
  });

  it('manages selection, camera focus, exploded view, custom GLB mode, and error fallback in useHardwareStudioStore without mutating Phase 2 runtime', () => {
    useDeviceRuntimeStore.getState().powerOnDevice('zero', true);
    useDeviceRuntimeStore.getState().zeroOpenApp('subghz');

    const studio = useHardwareStudioStore.getState();
    studio.selectComponent('flipper-zero', 'fz-gpio-header', true);
    expect(useHardwareStudioStore.getState().selectedComponentId).toBe('fz-gpio-header');
    expect(useHardwareStudioStore.getState().focusTarget?.position).toEqual([-0.1, 0.82, 0]);
    expect(useHardwareStudioStore.getState().cameraRequestVersion).toBe(1);

    studio.setCameraPreset('back');
    expect(useHardwareStudioStore.getState().activePreset).toBe('back');
    expect(useHardwareStudioStore.getState().focusTarget).toBeNull();

    studio.toggleExplodedView();
    expect(useHardwareStudioStore.getState().explodedView).toBe(true);

    studio.toggleLayerVisibility('exterior-case');
    expect(useHardwareStudioStore.getState().layerVisibility['exterior-case']).toBe(false);
    studio.resetLayers();
    expect(useHardwareStudioStore.getState().layerVisibility['exterior-case']).toBe(true);

    studio.loadCustomGlb('blob:mock-url', 'custom-shell.glb');
    expect(useHardwareStudioStore.getState().customGlbName).toBe('custom-shell.glb');
    expect(useHardwareStudioStore.getState().explodedView).toBe(false);

    studio.setSimulatedLoadError(true);
    expect(useHardwareStudioStore.getState().simulatedLoadError).toBe(true);
    studio.clearCustomGlb();
    expect(useHardwareStudioStore.getState().simulatedLoadError).toBe(false);

    studio.clearOnDeviceChange();
    expect(useHardwareStudioStore.getState().selectedComponentId).toBeNull();
    expect(useHardwareStudioStore.getState().activePreset).toBe('iso');

    // Phase 2 runtime state stays completely intact
    expect(useDeviceRuntimeStore.getState().zero.powerState).toBe('on');
    expect(useDeviceRuntimeStore.getState().zero.activeAppId).toBe('subghz');
  });
});
