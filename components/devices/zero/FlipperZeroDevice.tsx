'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CornerDownLeft,
  Undo2,
  LayoutGrid,
  Cpu,
  Box,
  Activity,
} from 'lucide-react';
import { getDeviceProfile } from '@/core/devices/profiles';
import { getTotalStorageBytes } from '@/core/filesystem/vfsService';
import { useDeviceStore } from '@/stores/useDeviceStore';
import { useDeviceRuntimeStore } from '@/stores/useDeviceRuntimeStore';
import { useFilesystemStore } from '@/stores/useFilesystemStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { DeviceControlPanel } from '@/components/devices/shared/DeviceControlPanel';
import { FlipperZeroScreen } from '@/components/devices/zero/FlipperZeroScreen';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

export function FlipperZeroDevice() {
  const profile = getDeviceProfile('flipper-zero');
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const reducedMotion = usePreferencesStore((state) => state.reducedMotion);

  const nodes = useFilesystemStore((state) => state.nodes);
  const storageUsedBytes = getTotalStorageBytes(nodes);

  const zero = useDeviceRuntimeStore((state) => state.zero);
  const powerOnDevice = useDeviceRuntimeStore((state) => state.powerOnDevice);
  const powerOffDevice = useDeviceRuntimeStore((state) => state.powerOffDevice);
  const restartDevice = useDeviceRuntimeStore((state) => state.restartDevice);
  const toggleCharging = useDeviceRuntimeStore((state) => state.toggleCharging);
  const zeroNavigate = useDeviceRuntimeStore((state) => state.zeroNavigate);
  const zeroConfirm = useDeviceRuntimeStore((state) => state.zeroConfirm);
  const zeroBack = useDeviceRuntimeStore((state) => state.zeroBack);
  const zeroOpenMenu = useDeviceRuntimeStore((state) => state.zeroOpenMenu);
  const zeroOpenApp = useDeviceRuntimeStore((state) => state.zeroOpenApp);
  const updateZeroSettings = useDeviceRuntimeStore((state) => state.updateZeroSettings);
  const resetZeroSettings = useDeviceRuntimeStore((state) => state.resetZeroSettings);

  useEffect(() => {
    setSelectedDeviceId('flipper-zero');
  }, [setSelectedDeviceId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      if (event.altKey && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        if (zero.powerState === 'off') {
          powerOnDevice('zero', reducedMotion);
        } else {
          powerOffDevice('zero', reducedMotion);
        }
        return;
      }

      if (zero.powerState !== 'on') return;
      // Avoid hijacking directional keys when interacting inside File Browser or Settings forms
      if (
        zero.screen === 'app-view' &&
        (zero.activeAppId === 'file-browser' || zero.activeAppId === 'settings')
      ) {
        if (event.key === 'Escape') {
          event.preventDefault();
          zeroBack();
        }
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        zeroNavigate('up');
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        zeroNavigate('down');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        zeroNavigate('left');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        zeroNavigate('right');
      } else if (event.key === 'Enter') {
        event.preventDefault();
        zeroConfirm();
      } else if (event.key === 'Escape' || event.key === 'Backspace') {
        event.preventDefault();
        zeroBack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    powerOffDevice,
    powerOnDevice,
    reducedMotion,
    zero.activeAppId,
    zero.powerState,
    zero.screen,
    zeroBack,
    zeroConfirm,
    zeroNavigate,
  ]);

  const isPoweredOn = zero.powerState === 'on';

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Flipper Zero Virtual Device"
        description="Compact handheld embedded simulator featuring monochrome display controls, D-pad navigation, 12 application categories, local file browser, and persisted settings."
        kicker={`${profile.codeName} · ${profile.formFactor}`}
        statusText={`Power: ${zero.powerState} · Simulated`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              onClick={() => setSelectedDeviceId('flipper-zero')}
            >
              <Link href="/hardware-studio">
                <Box className="h-3.5 w-3.5" />
                <span>3D Hardware Studio</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/simulation">
                <Activity className="h-3.5 w-3.5" />
                <span>Simulation Engine</span>
              </Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/devices/one">Switch to Flipper One</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Compact Handheld Hardware Chassis */}
        <section
          aria-label="Flipper Zero handheld simulator"
          className="lg:col-span-7 flex flex-col items-center"
        >
          <div
            data-haptic-pulse={zero.hapticPulseCount}
            className={cn(
              'w-full max-w-[540px] rounded-2xl border border-[#2B3544] bg-[#11161E] p-5 sm:p-6 shadow-xl space-y-6 transition-transform duration-100',
              zero.settings.hapticEnabled && zero.hapticPulseCount > 0 ? 'ring-1 ring-primary/30' : '',
            )}
          >
            {/* Chassis header */}
            <div className="flex items-center justify-between gap-3 text-xs font-mono text-muted-foreground">
              <span className="flex items-center gap-2 text-foreground font-semibold">
                <Cpu className="h-3.5 w-3.5 text-primary" />
                <span>FLIPPER ZERO</span>
              </span>
              <span>{zero.settings.deviceName}</span>
            </div>

            {/* LCD Bezel */}
            <div className="rounded-lg border border-[#242D3B] bg-[#090C10] p-2.5">
              <FlipperZeroScreen
                runtime={zero}
                storageUsedBytes={storageUsedBytes}
                onSelectApp={zeroOpenApp}
                onBack={zeroBack}
                onOpenMenu={zeroOpenMenu}
                onPowerOn={() => powerOnDevice('zero', reducedMotion)}
                onUpdateSettings={updateZeroSettings}
                onResetSettings={resetZeroSettings}
              />
            </div>

            {/* Physical Tactile Controls: D-Pad + Back + Menu */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 px-2">
              {/* D-Pad */}
              <div
                role="group"
                aria-label="Directional navigation pad"
                className="grid grid-cols-3 gap-1.5 w-[156px]"
              >
                <div />
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => zeroNavigate('up')}
                  aria-label="Navigate Up"
                  className="h-11 w-12 rounded-md border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <div />

                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => zeroNavigate('left')}
                  aria-label="Navigate Left"
                  className="h-11 w-12 rounded-md border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={zeroConfirm}
                  aria-label="Confirm / OK"
                  className="h-11 w-12 rounded-md border border-primary/70 bg-primary/15 text-emerald-300 hover:bg-primary/25 disabled:opacity-40 flex items-center justify-center font-mono text-xs font-semibold cursor-pointer active:scale-95 transition-transform"
                >
                  OK
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => zeroNavigate('right')}
                  aria-label="Navigate Right"
                  className="h-11 w-12 rounded-md border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div />
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => zeroNavigate('down')}
                  aria-label="Navigate Down"
                  className="h-11 w-12 rounded-md border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <div />
              </div>

              {/* Action Buttons */}
              <div className="flex sm:flex-col items-center gap-3 w-full sm:w-auto justify-center">
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={zeroBack}
                  aria-label="Back button"
                  className="inline-flex h-11 min-w-[120px] items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 text-xs font-medium text-foreground hover:bg-accent disabled:opacity-40 cursor-pointer active:scale-95 transition-transform"
                >
                  <Undo2 className="h-4 w-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={zeroOpenMenu}
                  aria-label="Toggle Menu / Launcher"
                  className="inline-flex h-11 min-w-[120px] items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-40 cursor-pointer active:scale-95 transition-transform"
                >
                  <LayoutGrid className="h-4 w-4 text-primary" />
                  <span>Menu / Grid</span>
                </button>

                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={zeroConfirm}
                  aria-label="Select item"
                  className="hidden sm:inline-flex h-10 min-w-[120px] items-center justify-center gap-2 rounded-md border border-border bg-background px-4 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 cursor-pointer"
                >
                  <CornerDownLeft className="h-3.5 w-3.5" />
                  <span>Select</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Control & Information Panel */}
        <aside className="lg:col-span-5 space-y-6">
          <DeviceControlPanel
            deviceLabel={`${profile.name} (${profile.codeName})`}
            deviceName={zero.settings.deviceName}
            powerState={zero.powerState}
            status={zero.status}
            storageUsedBytes={storageUsedBytes}
            lastFeedbackLabel={zero.lastFeedbackLabel}
            onPowerOn={() => powerOnDevice('zero', reducedMotion)}
            onPowerOff={() => powerOffDevice('zero', reducedMotion)}
            onRestart={() => restartDevice('zero', reducedMotion)}
            onToggleCharging={() => toggleCharging('zero')}
          />

          <div className="rounded-lg border border-border bg-card p-5 space-y-2 text-xs">
            <div className="font-medium text-foreground">Hardware Reference Summary</div>
            <p className="text-muted-foreground leading-relaxed">
              {profile.hardware.processorSummary} · {profile.hardware.memorySummary}
            </p>
            <p className="text-muted-foreground leading-relaxed">
              {profile.hardware.referenceDisclosure}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
