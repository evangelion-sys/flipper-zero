import { DeviceId } from '@/types/device';
import {
  CameraPresetDefinition,
  CameraPresetId,
  ComponentCategory,
  HardwareComponentMeta,
  HardwareModelProvenance,
  LayerDefinition,
  ModelLayerId,
  VerificationStatus,
} from '@/core/hardware-studio/types';
import {
  FLIPPER_ZERO_COMPONENTS,
  FLIPPER_ZERO_PROVENANCE,
} from '@/core/hardware-studio/flipperZeroComponents';
import {
  FLIPPER_ONE_COMPONENTS,
  FLIPPER_ONE_PROVENANCE,
} from '@/core/hardware-studio/flipperOneComponents';

export const LAYER_DEFINITIONS: Record<ModelLayerId, LayerDefinition> = {
  'exterior-case': {
    id: 'exterior-case',
    label: 'Exterior Case',
    description: 'Outer housing shells, back plate, and protective optical windows.',
  },
  display: {
    id: 'display',
    label: 'Display',
    description: 'LCD display panel and front bezel assembly.',
  },
  buttons: {
    id: 'buttons',
    label: 'Buttons & Inputs',
    description: 'Directional navigation pad, confirm/back keys, and control cluster.',
  },
  connectors: {
    id: 'connectors',
    label: 'Connectors & Ports',
    description: 'GPIO headers, USB, Ethernet, HDMI, iButton, and card bays.',
  },
  'expansion-hardware': {
    id: 'expansion-hardware',
    label: 'Expansion Hardware',
    description: 'M.2 Key-B expansion slot, module card, and RF antenna rail.',
  },
  mainboard: {
    id: 'mainboard',
    label: 'Mainboard (Conceptual)',
    description: 'Conceptual internal PCB carrier representing documented MCU/SoC blocks.',
  },
  'internal-assembly': {
    id: 'internal-assembly',
    label: 'Internal Assembly (Conceptual)',
    description: 'Conceptual battery and sub-assembly placement where internal CAD is absent.',
  },
};

export const VERIFICATION_LABELS: Record<
  VerificationStatus,
  { label: string; toneClass: string; summary: string }
> = {
  verified: {
    label: 'Verified',
    toneClass: 'text-emerald-400',
    summary: 'Matches published manufacturer specifications or open hardware mechanics.',
  },
  approximate: {
    label: 'Approximate',
    toneClass: 'text-amber-400',
    summary: 'Proportioned from published dimensions/docs; exact mesh geometry is procedural.',
  },
  conceptual: {
    label: 'Conceptual',
    toneClass: 'text-sky-400',
    summary: 'Educational schematic block; internal CAD is omitted or unconfirmed.',
  },
  'not-documented': {
    label: 'Not documented',
    toneClass: 'text-muted-foreground',
    summary: 'Manufacturer specification or exact layout is not publicly documented.',
  },
};

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  enclosure: 'Enclosure & Mechanics',
  display: 'Display',
  controls: 'User Controls',
  connectors: 'Connectors & Ports',
  'wireless-optical': 'Wireless & Optical',
  expansion: 'Expansion Bay',
  'internal-pcb': 'Mainboard (Conceptual)',
  power: 'Power Subsystem',
};

export function getHardwareModelProvenance(deviceId: DeviceId): HardwareModelProvenance {
  return deviceId === 'flipper-one' ? FLIPPER_ONE_PROVENANCE : FLIPPER_ZERO_PROVENANCE;
}

export function getComponentsForDevice(deviceId: DeviceId): HardwareComponentMeta[] {
  return deviceId === 'flipper-one' ? FLIPPER_ONE_COMPONENTS : FLIPPER_ZERO_COMPONENTS;
}

export function getComponentById(
  deviceId: DeviceId,
  componentId: string | null,
): HardwareComponentMeta | null {
  if (!componentId) return null;
  return getComponentsForDevice(deviceId).find((item) => item.id === componentId) ?? null;
}

export function getSupportedLayersForDevice(deviceId: DeviceId): LayerDefinition[] {
  const provenance = getHardwareModelProvenance(deviceId);
  return provenance.supportedLayers.map((id) => LAYER_DEFINITIONS[id]);
}

export function getCameraPresetsForDevice(deviceId: DeviceId): CameraPresetDefinition[] {
  const dist = deviceId === 'flipper-one' ? 6.6 : 4.8;
  const isoDist = deviceId === 'flipper-one' ? 5.6 : 4.0;

  const map: Record<CameraPresetId, CameraPresetDefinition> = {
    iso: {
      id: 'iso',
      label: 'Reset View',
      shortLabel: 'Reset',
      position: [isoDist * 0.72, isoDist * 0.48, isoDist * 0.88],
      target: [0, 0, 0],
    },
    front: {
      id: 'front',
      label: 'Front View',
      shortLabel: 'Front',
      position: [0, 0.15, dist],
      target: [0, 0, 0],
    },
    back: {
      id: 'back',
      label: 'Back View',
      shortLabel: 'Back',
      position: [0, 0.15, -dist],
      target: [0, 0, 0],
    },
    left: {
      id: 'left',
      label: 'Left View',
      shortLabel: 'Left',
      position: [-dist, 0.15, 0],
      target: [0, 0, 0],
    },
    right: {
      id: 'right',
      label: 'Right View',
      shortLabel: 'Right',
      position: [dist, 0.15, 0],
      target: [0, 0, 0],
    },
    top: {
      id: 'top',
      label: 'Top View',
      shortLabel: 'Top',
      position: [0, dist, 0.01],
      target: [0, 0, 0],
    },
    bottom: {
      id: 'bottom',
      label: 'Bottom View',
      shortLabel: 'Bottom',
      position: [0, -dist, 0.01],
      target: [0, 0, 0],
    },
  };

  return [
    map.front,
    map.back,
    map.left,
    map.right,
    map.top,
    map.bottom,
    map.iso,
  ];
}

export function getCameraPresetById(
  deviceId: DeviceId,
  presetId: CameraPresetId,
): CameraPresetDefinition {
  const presets = getCameraPresetsForDevice(deviceId);
  return presets.find((p) => p.id === presetId) ?? presets[presets.length - 1];
}
