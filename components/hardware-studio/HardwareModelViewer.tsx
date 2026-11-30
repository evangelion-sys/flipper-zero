'use client';

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF, Grid } from '@react-three/drei';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { DeviceId } from '@/types/device';
import {
  CameraPresetId,
  ModelLayerId,
  Vector3Tuple,
} from '@/core/hardware-studio/types';
import {
  getCameraPresetById,
  getComponentById,
  getHardwareModelProvenance,
} from '@/core/hardware-studio';
import {
  DEFAULT_SCENE_CONFIG,
  ModelLoadState,
  PerformanceTier,
  SceneConfig,
} from '@/components/hardware-studio/viewerTypes';
import { FlipperZeroModel } from '@/components/hardware-studio/models/FlipperZeroModel';
import { FlipperOneModel } from '@/components/hardware-studio/models/FlipperOneModel';
import { Button } from '@/components/ui/button';

// Pre-allocated math helpers outside render loops to avoid GC churn
const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _dirVec = new THREE.Vector3();

interface ViewerErrorBoundaryProps {
  resetKey: string;
  onError: (err: Error) => void;
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ViewerErrorBoundaryState {
  hasError: boolean;
}

class ViewerErrorBoundary extends Component<ViewerErrorBoundaryProps, ViewerErrorBoundaryState> {
  public state: ViewerErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ViewerErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidUpdate(prevProps: ViewerErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  public componentDidCatch(error: Error): void {
    this.props.onError(error);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function mountStudioEnvironment(gl: THREE.WebGLRenderer, scene: THREE.Scene): () => void {
  const pmrem = new THREE.PMREMGenerator(gl);
  const roomEnv = new RoomEnvironment();
  const renderTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = renderTarget.texture;
  roomEnv.dispose();
  pmrem.dispose();

  return () => {
    scene.environment = null;
    renderTarget.dispose();
  };
}

function StudioEnvironment() {
  const getThree = useThree((state) => state.get);

  useEffect(() => {
    const { gl, scene } = getThree();
    return mountStudioEnvironment(gl, scene);
  }, [getThree]);

  return null;
}

function LoadedCustomGltf({
  url,
  onLoaded,
}: {
  url: string;
  onLoaded: () => void;
}) {
  const gltf = useGLTF(url);

  const normalizedScene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 3.8 / maxDim;
    cloned.position.sub(center).multiplyScalar(scale);
    cloned.scale.setScalar(scale);
    return cloned;
  }, [gltf.scene]);

  useEffect(() => {
    onLoaded();
  }, [normalizedScene, onLoaded]);

  useEffect(() => {
    return () => {
      normalizedScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            mat?.dispose?.();
          }
        }
      });
    };
  }, [normalizedScene]);

  return <primitive object={normalizedScene} />;
}

interface CameraRigProps {
  deviceId: DeviceId;
  activePreset: CameraPresetId;
  cameraRequestVersion: number;
  focusTarget: { position: Vector3Tuple; distance: number } | null;
  autoRotate: boolean;
  effectiveReduced: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

function computeGoalVectors(
  cam: THREE.Camera,
  controls: OrbitControlsImpl,
  deviceId: DeviceId,
  activePreset: CameraPresetId,
  focusTarget: { position: Vector3Tuple; distance: number } | null,
) {
  if (focusTarget) {
    _goalTarget.set(...focusTarget.position);
    _dirVec.copy(cam.position).sub(controls.target);
    if (_dirVec.lengthSq() < 0.001) _dirVec.set(0.6, 0.4, 0.8);
    _dirVec.normalize().multiplyScalar(focusTarget.distance);
    _goalPos.copy(_goalTarget).add(_dirVec);
  } else {
    const preset = getCameraPresetById(deviceId, activePreset);
    _goalPos.set(...preset.position);
    _goalTarget.set(...preset.target);
  }
}

function stepDampedCamera(
  cam: THREE.Camera,
  controls: OrbitControlsImpl,
  deviceId: DeviceId,
  activePreset: CameraPresetId,
  focusTarget: { position: Vector3Tuple; distance: number } | null,
  delta: number,
): boolean {
  computeGoalVectors(cam, controls, deviceId, activePreset, focusTarget);

  const dt = Math.min(delta, 0.1);
  cam.position.x = THREE.MathUtils.damp(cam.position.x, _goalPos.x, 7, dt);
  cam.position.y = THREE.MathUtils.damp(cam.position.y, _goalPos.y, 7, dt);
  cam.position.z = THREE.MathUtils.damp(cam.position.z, _goalPos.z, 7, dt);

  controls.target.x = THREE.MathUtils.damp(controls.target.x, _goalTarget.x, 7, dt);
  controls.target.y = THREE.MathUtils.damp(controls.target.y, _goalTarget.y, 7, dt);
  controls.target.z = THREE.MathUtils.damp(controls.target.z, _goalTarget.z, 7, dt);
  controls.update();

  if (
    cam.position.distanceToSquared(_goalPos) < 0.0005 &&
    controls.target.distanceToSquared(_goalTarget) < 0.0005
  ) {
    cam.position.copy(_goalPos);
    controls.target.copy(_goalTarget);
    controls.update();
    return true;
  }
  return false;
}

function CameraRig({
  deviceId,
  activePreset,
  cameraRequestVersion,
  focusTarget,
  autoRotate,
  effectiveReduced,
  controlsRef,
}: CameraRigProps) {
  const getThree = useThree((state) => state.get);
  const isAnimatingRef = useRef(false);
  const lastVersionRef = useRef(-1);

  useEffect(() => {
    if (lastVersionRef.current !== cameraRequestVersion) {
      lastVersionRef.current = cameraRequestVersion;
      isAnimatingRef.current = true;

      if (effectiveReduced && controlsRef.current) {
        const { camera } = getThree();
        computeGoalVectors(camera, controlsRef.current, deviceId, activePreset, focusTarget);
        camera.position.copy(_goalPos);
        controlsRef.current.target.copy(_goalTarget);
        controlsRef.current.update();
        isAnimatingRef.current = false;
      }
    }
  }, [activePreset, cameraRequestVersion, controlsRef, deviceId, effectiveReduced, focusTarget, getThree]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls || !isAnimatingRef.current) return;
    const settled = stepDampedCamera(
      state.camera,
      controls,
      deviceId,
      activePreset,
      focusTarget,
      delta,
    );
    if (settled) {
      isAnimatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!effectiveReduced}
      dampingFactor={0.08}
      enablePan
      enableZoom
      enableRotate
      autoRotate={autoRotate && !effectiveReduced}
      autoRotateSpeed={1.2}
      minDistance={1.4}
      maxDistance={12}
      onStart={() => {
        isAnimatingRef.current = false;
      }}
    />
  );
}

function detectWebGLCapabilities(): { supported: boolean; isSoftware: boolean } {
  if (typeof document === 'undefined') return { supported: false, isSoftware: true };
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftware: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      supported: true,
      isSoftware: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
    };
  } catch {
    return { supported: false, isSoftware: true };
  }
}

export interface HardwareModelViewerProps {
  deviceId: DeviceId;
  selectedComponentId: string | null;
  hoveredComponentId: string | null;
  activePreset: CameraPresetId;
  cameraRequestVersion: number;
  focusTarget: { position: Vector3Tuple; distance: number } | null;
  autoRotate: boolean;
  explodedView: boolean;
  layerVisibility: Record<ModelLayerId, boolean>;
  customGlbUrl: string | null;
  customGlbName: string | null;
  simulatedLoadError: boolean;
  sceneConfig?: SceneConfig;
  performanceTier?: PerformanceTier;
  heightClass?: string;
  onSelectComponent: (componentId: string | null) => void;
  onHoverComponent: (componentId: string | null) => void;
  onClearSimulatedError?: () => void;
  onClearCustomGlb?: () => void;
  onLoadStateChange?: (state: ModelLoadState) => void;
}

export function HardwareModelViewer({
  deviceId,
  selectedComponentId,
  hoveredComponentId,
  activePreset,
  cameraRequestVersion,
  focusTarget,
  autoRotate,
  explodedView,
  layerVisibility,
  customGlbUrl,
  customGlbName,
  simulatedLoadError,
  sceneConfig = DEFAULT_SCENE_CONFIG,
  performanceTier = 'standard',
  heightClass = 'h-[480px] sm:h-[540px]',
  onSelectComponent,
  onHoverComponent,
  onClearSimulatedError,
  onClearCustomGlb,
  onLoadStateChange,
}: HardwareModelViewerProps) {
  const webglCaps = useMemo(() => detectWebGLCapabilities(), []);
  const effectiveReduced = performanceTier === 'reduced' || webglCaps.isSoftware;
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [customLoadState, setCustomLoadState] = useState<ModelLoadState>('loaded');
  const [contextLost, setContextLost] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const provenance = getHardwareModelProvenance(deviceId);
  const hoveredMeta = getComponentById(deviceId, hoveredComponentId);
  const initialPreset = getCameraPresetById(deviceId, 'iso');

  const isLoadingCustom = Boolean(customGlbUrl) && customLoadState === 'loading';

  const handleCustomLoaded = React.useCallback(() => {
    setCustomLoadState('loaded');
    onLoadStateChange?.('loaded');
  }, [onLoadStateChange]);

  const handleFallbackRecovery = () => {
    setErrorMessage(null);
    setContextLost(false);
    setCustomLoadState('loaded');
    onClearSimulatedError?.();
    onClearCustomGlb?.();
  };

  if (simulatedLoadError || contextLost || !webglCaps.supported) {
    return (
      <div
        role="region"
        aria-label={`3D CAD Viewport Fallback: ${provenance.modelTitle}`}
        className={`relative ${heightClass} w-full overflow-hidden rounded-lg border border-border bg-card flex flex-col items-center justify-center p-6 text-center space-y-3`}
      >
        <AlertTriangle className="h-6 w-6 text-amber-400" />
        <div className="space-y-1">
          <div className="font-display text-base font-semibold text-foreground">
            {simulatedLoadError
              ? '3D Model Load Failure Fallback'
              : contextLost
                ? 'WebGL Context Interrupted'
                : '3D WebGL Context Unavailable'}
          </div>
          <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
            {simulatedLoadError
              ? errorMessage ??
                'The requested 3D asset could not be loaded or parsed cleanly. The fallback keeps the rest of Hardware Studio responsive.'
              : contextLost
                ? 'Browser graphics context was suspended. Restore the interactive hardware model when ready.'
                : `Hardware 3D viewport (${provenance.modelTitle}) requires an active WebGL context. Component metadata, layers, and provenance remain fully accessible.`}
          </p>
        </div>
        {(simulatedLoadError || contextLost) && (
          <Button type="button" size="sm" variant="secondary" onClick={handleFallbackRecovery}>
            Restore Procedural Hardware Model
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={`3D CAD Viewport: ${provenance.modelTitle}`}
      className={`relative ${heightClass} w-full overflow-hidden rounded-lg border border-border bg-[#07090D]`}
    >
      {/* Subtle Top-Left Viewport Identity Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[80%] space-y-0.5">
        <div className="text-xs font-medium text-foreground">
          {customGlbName ? `Custom GLB: ${customGlbName}` : provenance.modelTitle}
        </div>
        <div className="text-[11px] font-mono text-muted-foreground">
          {customGlbUrl
            ? 'External GLTF/GLB Inspection · Single-Mesh Controls'
            : `${provenance.dimensionsMm.width} × ${provenance.dimensionsMm.height} × ${provenance.dimensionsMm.depth} mm · Approximate Visualization`}
        </div>
        {hoveredMeta && (
          <div className="text-[11px] font-mono text-emerald-400 pt-0.5">
            Hover: {hoveredMeta.name}
          </div>
        )}
      </div>

      <ViewerErrorBoundary
        resetKey={`${deviceId}-${customGlbUrl ?? 'procedural'}`}
        onError={(err) => {
          setCustomLoadState('error');
          setErrorMessage(err.message || 'Failed to parse requested 3D GLTF/GLB asset.');
          onLoadStateChange?.('error');
        }}
        fallback={
          <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-3 bg-card">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <div className="text-sm font-medium text-foreground">3D Asset Load Error</div>
            <p className="text-xs text-muted-foreground max-w-sm">
              {errorMessage ?? 'Unable to parse the requested GLB file.'}
            </p>
            <Button type="button" size="sm" variant="secondary" onClick={handleFallbackRecovery}>
              Return to Procedural Model
            </Button>
          </div>
        }
      >
        <Canvas
          key={deviceId}
          shadows={!effectiveReduced}
          dpr={effectiveReduced ? 1 : [1, 1.75]}
          gl={{
            antialias: !effectiveReduced,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: sceneConfig.toneMappingExposure,
          }}
          camera={{
            position: initialPreset.position,
            fov: sceneConfig.camera.fov,
            near: 0.05,
            far: 100,
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            canvas.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            canvas.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
          onPointerMissed={() => onSelectComponent(null)}
        >
          <color attach="background" args={['#080B10']} />
          <fog attach="fog" args={['#080B10', 11, 24]} />

          <StudioEnvironment />

          {/* Warm key, cool sky/ground fill, and rim illumination */}
          <hemisphereLight args={['#94A3B8', '#141922', 0.55]} />
          <directionalLight
            position={[4.5, 6.5, 5]}
            intensity={1.35}
            color="#FFF4E6"
            castShadow={!effectiveReduced}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          <directionalLight position={[-5, 3, -4.5]} intensity={0.65} color="#BAE6FD" />

          {sceneConfig.showReferenceGrid && (
            <Grid
              position={[0, -1.65, 0]}
              args={[14, 14]}
              cellSize={0.5}
              cellColor="#1A222D"
              sectionSize={2}
              sectionColor="#273445"
              fadeDistance={14}
            />
          )}

          {customGlbUrl ? (
            <Suspense fallback={null}>
              <LoadedCustomGltf url={customGlbUrl} onLoaded={handleCustomLoaded} />
            </Suspense>
          ) : deviceId === 'flipper-one' ? (
            <FlipperOneModel
              selectedId={selectedComponentId}
              hoveredId={hoveredComponentId}
              exploded={explodedView}
              layerVisibility={layerVisibility}
              onSelect={(id) => onSelectComponent(id)}
              onHoverChange={onHoverComponent}
            />
          ) : (
            <FlipperZeroModel
              selectedId={selectedComponentId}
              hoveredId={hoveredComponentId}
              exploded={explodedView}
              layerVisibility={layerVisibility}
              onSelect={(id) => onSelectComponent(id)}
              onHoverChange={onHoverComponent}
            />
          )}

          <CameraRig
            deviceId={deviceId}
            activePreset={activePreset}
            cameraRequestVersion={cameraRequestVersion}
            focusTarget={focusTarget}
            autoRotate={autoRotate}
            effectiveReduced={effectiveReduced}
            controlsRef={controlsRef}
          />
        </Canvas>
      </ViewerErrorBoundary>

      {isLoadingCustom && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/80 z-20">
          <div className="flex items-center gap-2 text-xs font-mono text-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Parsing GLB hardware asset...</span>
          </div>
        </div>
      )}

      {/* Subtle Bottom Helper Text */}
      <div className="pointer-events-none absolute bottom-2.5 left-3 z-10 text-[11px] font-mono text-muted-foreground hidden sm:block">
        Drag: Orbit · Scroll / Pinch: Zoom · Right-Drag: Pan · Click Part: Inspect
      </div>
    </div>
  );
}
