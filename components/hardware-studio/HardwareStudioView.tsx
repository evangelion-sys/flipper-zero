'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, SlidersHorizontal, ChevronDown, ChevronUp, Activity } from 'lucide-react';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { DynamicHardwareViewer } from '@/components/hardware-studio/DynamicHardwareViewer';
import { DeviceModelSelector } from '@/components/hardware-studio/DeviceModelSelector';
import { LayerPanel } from '@/components/hardware-studio/LayerPanel';
import { ModelToolbar } from '@/components/hardware-studio/ModelToolbar';
import { ComponentInspector } from '@/components/hardware-studio/ComponentInspector';
import { DEFAULT_SCENE_CONFIG } from '@/components/hardware-studio/viewerTypes';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useHardwareStudioStore } from '@/stores/useHardwareStudioStore';
import { getDeviceProfile } from '@/core/devices/profiles';
import { getHardwareModelProvenance } from '@/core/hardware-studio';
import { DeviceId } from '@/types/device';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function HardwareStudioView() {
  const selectedDeviceId = useDeviceStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const reducedMotion = usePreferencesStore((state) => state.reducedMotion);

  const selectedComponentId = useHardwareStudioStore((state) => state.selectedComponentId);
  const hoveredComponentId = useHardwareStudioStore((state) => state.hoveredComponentId);
  const activePreset = useHardwareStudioStore((state) => state.activePreset);
  const cameraRequestVersion = useHardwareStudioStore((state) => state.cameraRequestVersion);
  const focusTarget = useHardwareStudioStore((state) => state.focusTarget);
  const autoRotate = useHardwareStudioStore((state) => state.autoRotate);
  const explodedView = useHardwareStudioStore((state) => state.explodedView);
  const layerVisibility = useHardwareStudioStore((state) => state.layerVisibility);
  const educationalMode = useHardwareStudioStore((state) => state.educationalMode);
  const showReferenceGrid = useHardwareStudioStore((state) => state.showReferenceGrid);
  const performanceTier = useHardwareStudioStore((state) => state.performanceTier);
  const customGlbUrl = useHardwareStudioStore((state) => state.customGlbUrl);
  const customGlbName = useHardwareStudioStore((state) => state.customGlbName);
  const simulatedLoadError = useHardwareStudioStore((state) => state.simulatedLoadError);

  const selectComponent = useHardwareStudioStore((state) => state.selectComponent);
  const setHoveredComponent = useHardwareStudioStore((state) => state.setHoveredComponent);
  const focusSelectedComponent = useHardwareStudioStore((state) => state.focusSelectedComponent);
  const setCameraPreset = useHardwareStudioStore((state) => state.setCameraPreset);
  const resetCamera = useHardwareStudioStore((state) => state.resetCamera);
  const toggleAutoRotate = useHardwareStudioStore((state) => state.toggleAutoRotate);
  const toggleExplodedView = useHardwareStudioStore((state) => state.toggleExplodedView);
  const toggleLayerVisibility = useHardwareStudioStore((state) => state.toggleLayerVisibility);
  const resetLayers = useHardwareStudioStore((state) => state.resetLayers);
  const setEducationalMode = useHardwareStudioStore((state) => state.setEducationalMode);
  const setShowReferenceGrid = useHardwareStudioStore((state) => state.setShowReferenceGrid);
  const setPerformanceTier = useHardwareStudioStore((state) => state.setPerformanceTier);
  const loadCustomGlb = useHardwareStudioStore((state) => state.loadCustomGlb);
  const clearCustomGlb = useHardwareStudioStore((state) => state.clearCustomGlb);
  const setSimulatedLoadError = useHardwareStudioStore((state) => state.setSimulatedLoadError);
  const clearOnDeviceChange = useHardwareStudioStore((state) => state.clearOnDeviceChange);

  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const profile = getDeviceProfile(selectedDeviceId);
  const provenance = getHardwareModelProvenance(selectedDeviceId);
  const isCustomGlbMode = Boolean(customGlbUrl);
  const explodeSupported = provenance.supportsExplodedView && !isCustomGlbMode;

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        ['input', 'textarea', 'select'].includes(event.target.tagName.toLowerCase())
      ) {
        return;
      }

      if (event.key === 'Escape') {
        selectComponent(selectedDeviceId, null);
      } else if (event.key.toLowerCase() === 'r') {
        resetCamera();
      } else if (event.key.toLowerCase() === 'e' && explodeSupported) {
        toggleExplodedView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [explodeSupported, resetCamera, selectComponent, selectedDeviceId, toggleExplodedView]);

  const handleSelectDevice = (id: DeviceId) => {
    if (id === selectedDeviceId) return;
    setSelectedDeviceId(id);
    clearOnDeviceChange();
  };

  const handleToggleFullscreen = async () => {
    const container = viewportContainerRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Gracefully ignore fullscreen denial in restricted iframe environments
    }
  };

  return (
    <div className="space-y-6">
      <EnvironmentHeader
        title="3D Hardware Studio"
        description="Interactive Three.js & React Three Fiber inspection studio for Flipper Zero and Flipper One approximate mechanical models, layers, exploded assembly, and educational subsystem inspection."
        kicker={`Active Device: ${profile.name} (${profile.codeName})`}
        statusText="Phase 3 Studio Active · Approximate Procedural Models"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link href="/simulation">
                <Activity className="h-4 w-4" />
                <span>Simulation Engine</span>
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/devices/${profile.slug}`}>
                <span>Open {profile.name} Simulator</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        }
      />

      {/* Mobile Drawer Toggle for Left Controls */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileToolsOpen((prev) => !prev)}
          className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
            <span>Model Selector &amp; Layers ({profile.name})</span>
          </span>
          {mobileToolsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* Main 3-Column Engineering Workstation Layout */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Panel: Device Model Selector, Layers & Viewer Preferences */}
        <aside
          aria-label="Model selector and layer controls"
          className={cn(
            'lg:col-span-3 space-y-4',
            mobileToolsOpen ? 'block' : 'hidden lg:block',
          )}
        >
          <DeviceModelSelector
            activeDeviceId={selectedDeviceId}
            customGlbUrl={customGlbUrl}
            customGlbName={customGlbName}
            simulatedLoadError={simulatedLoadError}
            onSelectDevice={handleSelectDevice}
            onLoadCustomGlb={loadCustomGlb}
            onClearCustomGlb={clearCustomGlb}
            onTriggerErrorTest={() => setSimulatedLoadError(true)}
          />

          <LayerPanel
            deviceId={selectedDeviceId}
            layerVisibility={layerVisibility}
            selectedComponentId={selectedComponentId}
            disabled={isCustomGlbMode}
            onToggleLayer={toggleLayerVisibility}
            onResetLayers={resetLayers}
            onSelectComponent={(id) => selectComponent(selectedDeviceId, id, true)}
          />

          <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
            <div className="font-medium text-foreground">Viewport Rendering</div>
            <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-background p-1">
              {(['standard', 'reduced'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setPerformanceTier(tier)}
                  aria-pressed={performanceTier === tier}
                  className={cn(
                    'py-1.5 rounded-sm text-[11px] font-medium capitalize transition-colors cursor-pointer',
                    performanceTier === tier
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tier}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <label htmlFor="studio-grid-toggle" className="text-muted-foreground cursor-pointer">
                Reference Lab Grid
              </label>
              <Switch
                id="studio-grid-toggle"
                checked={showReferenceGrid}
                onCheckedChange={setShowReferenceGrid}
              />
            </div>
          </div>
        </aside>

        {/* Center Viewport + Bottom Toolbar */}
        <section
          ref={viewportContainerRef}
          aria-label="3D Hardware Viewport"
          className={cn(
            'lg:col-span-6 space-y-3',
            isFullscreen ? 'bg-background p-4 flex flex-col justify-between h-screen' : '',
          )}
        >
          <DynamicHardwareViewer
            deviceId={selectedDeviceId}
            selectedComponentId={selectedComponentId}
            hoveredComponentId={hoveredComponentId}
            activePreset={activePreset}
            cameraRequestVersion={cameraRequestVersion}
            focusTarget={focusTarget}
            autoRotate={autoRotate && !reducedMotion}
            explodedView={explodedView && explodeSupported}
            layerVisibility={layerVisibility}
            customGlbUrl={customGlbUrl}
            customGlbName={customGlbName}
            simulatedLoadError={simulatedLoadError}
            sceneConfig={{ ...DEFAULT_SCENE_CONFIG, showReferenceGrid }}
            performanceTier={reducedMotion ? 'reduced' : performanceTier}
            heightClass={isFullscreen ? 'flex-1 min-h-0' : 'h-[420px] sm:h-[520px]'}
            onSelectComponent={(id) => selectComponent(selectedDeviceId, id, false)}
            onHoverComponent={setHoveredComponent}
            onClearSimulatedError={() => setSimulatedLoadError(false)}
            onClearCustomGlb={clearCustomGlb}
          />

          <ModelToolbar
            deviceId={selectedDeviceId}
            activePreset={activePreset}
            explodedView={explodedView && explodeSupported}
            explodeSupported={explodeSupported}
            explodeDisabledReason="External GLB meshes cannot be safely separated automatically."
            autoRotate={autoRotate && !reducedMotion}
            isFullscreen={isFullscreen}
            onSelectPreset={setCameraPreset}
            onToggleExploded={toggleExplodedView}
            onToggleAutoRotate={toggleAutoRotate}
            onResetCamera={resetCamera}
            onToggleFullscreen={handleToggleFullscreen}
          />
        </section>

        {/* Right Panel: Selected Component Inspector & Educational Mode */}
        <aside aria-label="Component inspection panel" className="lg:col-span-3">
          <ComponentInspector
            deviceId={selectedDeviceId}
            selectedComponentId={selectedComponentId}
            educationalMode={educationalMode}
            onToggleEducationalMode={setEducationalMode}
            onFocusComponent={() => focusSelectedComponent(selectedDeviceId)}
            onClearSelection={() => selectComponent(selectedDeviceId, null)}
            onSelectComponent={(id) => selectComponent(selectedDeviceId, id, true)}
          />
        </aside>
      </div>
    </div>
  );
}
