'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  TerminalSquare,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Undo2,
  LayoutGrid,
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
import { FlipperOneScreen } from '@/components/devices/one/FlipperOneScreen';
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

export function FlipperOneDevice() {
  const profile = getDeviceProfile('flipper-one');
  const setSelectedDeviceId = useDeviceStore((state) => state.setSelectedDeviceId);
  const reducedMotion = usePreferencesStore((state) => state.reducedMotion);

  const nodes = useFilesystemStore((state) => state.nodes);
  const storageUsedBytes = getTotalStorageBytes(nodes);

  const one = useDeviceRuntimeStore((state) => state.one);
  const powerOnDevice = useDeviceRuntimeStore((state) => state.powerOnDevice);
  const powerOffDevice = useDeviceRuntimeStore((state) => state.powerOffDevice);
  const restartDevice = useDeviceRuntimeStore((state) => state.restartDevice);
  const toggleCharging = useDeviceRuntimeStore((state) => state.toggleCharging);
  const oneNavigate = useDeviceRuntimeStore((state) => state.oneNavigate);
  const oneConfirm = useDeviceRuntimeStore((state) => state.oneConfirm);
  const oneBack = useDeviceRuntimeStore((state) => state.oneBack);
  const oneOpenLauncher = useDeviceRuntimeStore((state) => state.oneOpenLauncher);
  const oneOpenDesktop = useDeviceRuntimeStore((state) => state.oneOpenDesktop);
  const oneOpenApp = useDeviceRuntimeStore((state) => state.oneOpenApp);
  const updateOneSettings = useDeviceRuntimeStore((state) => state.updateOneSettings);
  const resetOneSettings = useDeviceRuntimeStore((state) => state.resetOneSettings);

  useEffect(() => {
    setSelectedDeviceId('flipper-one');
  }, [setSelectedDeviceId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return;

      if (event.altKey && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        if (one.powerState === 'off') {
          powerOnDevice('one', reducedMotion);
        } else {
          powerOffDevice('one', reducedMotion);
        }
        return;
      }

      if (one.powerState !== 'on') return;
      if (
        one.screen === 'app-window' &&
        (one.activeAppId === 'file-manager' || one.activeAppId === 'settings')
      ) {
        if (event.key === 'Escape') {
          event.preventDefault();
          oneBack();
        }
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        oneNavigate('up');
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        oneNavigate('down');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        oneNavigate('left');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        oneNavigate('right');
      } else if (event.key === 'Enter') {
        event.preventDefault();
        oneConfirm();
      } else if (event.key === 'Escape' || event.key === 'Backspace') {
        event.preventDefault();
        oneBack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    one.activeAppId,
    one.powerState,
    one.screen,
    oneBack,
    oneConfirm,
    oneNavigate,
    powerOffDevice,
    powerOnDevice,
    reducedMotion,
  ]);

  const isPoweredOn = one.powerState === 'on';

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Flipper One Virtual Device"
        description="Portable Linux-oriented educational workstation featuring a widescreen desktop shell, application launcher, virtual file manager, educational previews, and persisted settings."
        kicker={`${profile.codeName} · Provisional Hardware Profile`}
        statusText={`Power: ${one.powerState} · Simulated`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              onClick={() => setSelectedDeviceId('flipper-one')}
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
              <Link href="/devices/zero">Switch to Flipper Zero</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-12 items-start">
        {/* Portable Linux Workstation Chassis */}
        <section
          aria-label="Flipper One portable workstation simulator"
          className="xl:col-span-8"
        >
          <div
            data-haptic-pulse={one.hapticPulseCount}
            className={cn(
              'rounded-xl border border-[#2B3544] bg-[#0F141B] p-4 sm:p-5 shadow-xl space-y-4',
              one.settings.hapticEnabled && one.hapticPulseCount > 0 ? 'ring-1 ring-primary/30' : '',
            )}
          >
            <div className="flex items-center justify-between gap-3 text-xs font-mono text-muted-foreground">
              <span className="flex items-center gap-2 text-foreground font-semibold">
                <TerminalSquare className="h-3.5 w-3.5 text-primary" />
                <span>FLIPPER ONE · PORTABLE WORKSTATION</span>
              </span>
              <span>Provisional Model</span>
            </div>

            <FlipperOneScreen
              runtime={one}
              storageUsedBytes={storageUsedBytes}
              onOpenApp={oneOpenApp}
              onOpenLauncher={oneOpenLauncher}
              onOpenDesktop={oneOpenDesktop}
              onBack={oneBack}
              onPowerOn={() => powerOnDevice('one', reducedMotion)}
              onUpdateSettings={updateOneSettings}
              onResetSettings={resetOneSettings}
            />

            {/* Touch-friendly Quick Hardware Navigation Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => oneNavigate('left')}
                  aria-label="Navigate Left"
                  className="h-9 w-9 rounded border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => oneNavigate('up')}
                  aria-label="Navigate Up"
                  className="h-9 w-9 rounded border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => oneNavigate('down')}
                  aria-label="Navigate Down"
                  className="h-9 w-9 rounded border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={() => oneNavigate('right')}
                  aria-label="Navigate Right"
                  className="h-9 w-9 rounded border border-border bg-secondary text-foreground hover:bg-accent disabled:opacity-40 flex items-center justify-center cursor-pointer"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={oneConfirm}
                  className="h-9 px-3 rounded border border-primary/60 bg-primary/15 text-xs font-medium text-emerald-300 hover:bg-primary/25 disabled:opacity-40 cursor-pointer"
                >
                  Open Selected
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={oneBack}
                  className="inline-flex h-9 items-center gap-1.5 rounded border border-border bg-secondary px-3 text-xs text-foreground hover:bg-accent disabled:opacity-40 cursor-pointer"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!isPoweredOn}
                  onClick={oneOpenLauncher}
                  className="inline-flex h-9 items-center gap-1.5 rounded border border-border bg-card px-3 text-xs text-foreground hover:bg-secondary disabled:opacity-40 cursor-pointer"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-primary" />
                  <span>Launcher</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Control & Hardware Info Panel */}
        <aside className="xl:col-span-4 space-y-6">
          <DeviceControlPanel
            deviceLabel={`${profile.name} (${profile.codeName})`}
            deviceName={one.settings.deviceName}
            powerState={one.powerState}
            status={one.status}
            storageUsedBytes={storageUsedBytes}
            lastFeedbackLabel={one.lastFeedbackLabel}
            onPowerOn={() => powerOnDevice('one', reducedMotion)}
            onPowerOff={() => powerOffDevice('one', reducedMotion)}
            onRestart={() => restartDevice('one', reducedMotion)}
            onToggleCharging={() => toggleCharging('one')}
          />

          <div className="rounded-lg border border-border bg-card p-5 space-y-2 text-xs">
            <div className="font-medium text-foreground">Provisional Hardware Notice</div>
            <p className="text-muted-foreground leading-relaxed">
              {profile.hardware.referenceDisclosure}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
