export type ModelLoadState = 'empty' | 'loading' | 'loaded' | 'error';

export type PerformanceTier = 'standard' | 'reduced';

export interface ModelAssetDescriptor {
  id: string;
  label: string;
  glbUrl: string;
  certainty: 'verified-cad' | 'illustrative-reconstruction';
  attribution?: string;
}

export interface CameraPresetConfig {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  minDistance: number;
  maxDistance: number;
}

export interface SceneConfig {
  backgroundColor: string;
  toneMappingExposure: number;
  ambientIntensity: number;
  keyLightIntensity: number;
  showReferenceGrid: boolean;
  camera: CameraPresetConfig;
}

export const DEFAULT_SCENE_CONFIG: SceneConfig = {
  backgroundColor: '#080A0E',
  toneMappingExposure: 1.05,
  ambientIntensity: 0.45,
  keyLightIntensity: 1.2,
  showReferenceGrid: true,
  camera: {
    position: [2.4, 1.6, 2.8],
    target: [0, 0, 0],
    fov: 42,
    minDistance: 1.2,
    maxDistance: 8,
  },
};
