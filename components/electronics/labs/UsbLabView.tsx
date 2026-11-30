'use client';

import React from 'react';
import { Keyboard, Play, RotateCcw, Shield, StepForward, Usb } from 'lucide-react';
import { useElectronicsLabSession } from '@/hooks/useElectronicsLabSession';
import { ElectronicsStudioShell } from '@/components/electronics/shared/ElectronicsStudioShell';
import type { UsbLabState } from '@/core/simulation/modules/electronics/UsbLabModule';
import {
  SYNTHETIC_HID_KEY_PRESETS,
  SYNTHETIC_USB_DEVICES,
  USB_ENUMERATION_STAGES,
} from '@/core/electronics/usbFixtures';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function UsbLabView() {
  const {
    labMeta,
    deviceId,
    seed,
    setSeed,
    selectDevice,
    compatibility,
    sessionSnapshot,
    moduleState,
    gpioPins,
    sessionLogs,
    lastError,
    runAction,
    handleStart,
    handlePause,
    handleResume,
    handleStop,
    handleReset,
    handleRepeatWithSeed,
    logChallengeValidation,
  } = useElectronicsLabSession<UsbLabState>('usb');

  const profile = moduleState?.selectedProfile ?? SYNTHETIC_USB_DEVICES[0];
  const stage = moduleState?.enumerationStage ?? 'DETACHED';
  const stageIdx = USB_ENUMERATION_STAGES.findIndex((s) => s.stage === stage);

  const mainWorkspace = (
    <div className="space-y-4">
      {/* Synthetic USB Device Picker */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Usb className="h-4 w-4 text-primary" />
            <span>Synthetic Educational USB Profiles (Reserved VIDs)</span>
          </div>
          <span className="font-mono text-[11px] text-emerald-400">
            Zero WebUSB · Zero OS Injection
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2">
          {SYNTHETIC_USB_DEVICES.map((dev) => {
            const active = dev.id === profile.id;
            return (
              <button
                key={dev.id}
                type="button"
                onClick={() =>
                  void runAction(
                    'select-device',
                    { deviceId: dev.id },
                    `Attached synthetic USB device ${dev.vidHex}:${dev.pidHex}`,
                  )
                }
                className={cn(
                  'rounded-md border p-3 text-left transition-colors cursor-pointer space-y-1',
                  active
                    ? 'border-primary bg-primary/15 text-foreground'
                    : 'border-border bg-background/60 text-muted-foreground hover:text-foreground',
                )}
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-emerald-400 font-semibold">
                    {dev.vidHex}:{dev.pidHex}
                  </span>
                  <span>{dev.deviceClass}</span>
                </div>
                <div className="font-medium text-foreground">{dev.name}</div>
                <div className="text-[11px] text-muted-foreground line-clamp-2">{dev.summary}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Enumeration Timeline */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <div>
            <div className="font-medium text-foreground">
              USB Host Enumeration Timeline (EP0 Control Transfers)
            </div>
            <div className="font-mono text-[11px] text-muted-foreground">
              Current State: <span className="text-emerald-400">{stage}</span>
              {moduleState?.assignedAddress
                ? ` · Assigned Addr 0x0${moduleState.assignedAddress}`
                : ' · Default Addr 0x00'}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void runAction('step-enumeration', {}, 'Stepped USB enumeration')}
            >
              <StepForward className="h-3.5 w-3.5" />
              <span>Step</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                void runAction('run-enumeration', {}, `Enumerated ${profile.id} -> CONFIGURED`)
              }
            >
              <Play className="h-3.5 w-3.5" />
              <span>Simulate Full Enumeration</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => void runAction('reset-enumeration', {}, 'Detached synthetic USB')}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {USB_ENUMERATION_STAGES.map((st, idx) => {
            const reached = stageIdx >= idx;
            return (
              <div
                key={st.stage}
                className={cn(
                  'rounded border p-2.5 space-y-1',
                  reached
                    ? 'border-emerald-500/45 bg-emerald-950/20 text-foreground'
                    : 'border-border bg-background/40 text-muted-foreground',
                )}
              >
                <div className="font-mono text-[11px] font-semibold">{st.title}</div>
                <div className="text-[11px] opacity-85 leading-relaxed">{st.packetNote}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Isolated HID Report Builder (when HID profile or educational study selected) */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Keyboard className="h-4 w-4 text-sky-400" />
            <span>Isolated HID Boot Keyboard Report Model (Sandbox Only)</span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-300">
            <Shield className="h-3 w-3" />
            OS Keystroke Injection Disabled
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={(moduleState?.hidModifierMask ?? 0) & 0x02 ? 'default' : 'outline'}
            onClick={() =>
              void runAction('build-hid-report', {
                modifierMask: (moduleState?.hidModifierMask ?? 0) ^ 0x02,
                usageHex: moduleState?.hidUsageHex ?? '0x04',
              })
            }
          >
            Toggle L-Shift (0x02)
          </Button>

          {SYNTHETIC_HID_KEY_PRESETS.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant={moduleState?.hidUsageHex === preset.usageHex ? 'secondary' : 'outline'}
              onClick={() =>
                void runAction(
                  'build-hid-report',
                  {
                    modifierMask: moduleState?.hidModifierMask ?? 0x02,
                    usageHex: preset.usageHex,
                  },
                  `Built sandbox HID report for ${preset.label}`,
                )
              }
            >
              {preset.label}
            </Button>
          ))}
        </div>

        {moduleState?.lastHidReport && (
          <div className="rounded border border-border bg-background/60 p-3 space-y-1.5 font-mono">
            <div className="text-[11px] text-muted-foreground">
              8-Byte HID Input Report Frame ({moduleState.lastHidReport.modifierLabel} +{' '}
              {moduleState.lastHidReport.keyLabel}):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {moduleState.lastHidReport.reportBytesHex.map((b, i) => (
                <span
                  key={i}
                  className="rounded border border-emerald-500/40 bg-emerald-950/25 px-2 py-1 text-emerald-300"
                >
                  B{i}: 0x{b}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const inspectorPanel = (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3 text-xs">
      <div className="font-medium text-foreground border-b border-border pb-2">
        USB Descriptor Tree
      </div>

      <div className="rounded border border-border bg-background/50 p-3 space-y-1 font-mono text-[11px]">
        <div className="text-emerald-400 font-semibold">Device Descriptor</div>
        <div>VID:PID = {profile.vidHex}:{profile.pidHex}</div>
        <div>USB Spec = {profile.usbVersion}</div>
        <div>Max Power = {profile.maxPowerMa} mA</div>
        <div>Interfaces = {profile.interfaces.length}</div>
      </div>

      {profile.interfaces.map((iface) => (
        <div
          key={iface.bInterfaceNumber}
          className="rounded border border-border bg-background/50 p-3 space-y-1.5 font-mono text-[11px]"
        >
          <div className="text-sky-400 font-semibold">
            IF #{iface.bInterfaceNumber}: {iface.classLabel}
          </div>
          <div className="text-muted-foreground">
            Class {iface.bInterfaceClass} · SubClass {iface.bInterfaceSubClass}
          </div>
          <div className="space-y-1 pt-1 border-t border-border">
            {iface.endpoints.map((ep) => (
              <div key={ep.bEndpointAddress} className="text-foreground">
                EP {ep.bEndpointAddress} ({ep.direction} · {ep.transferType} ·{' '}
                {ep.wMaxPacketSize}B)
              </div>
            ))}
          </div>
        </div>
      ))}

      {profile.hidReportExplanation && (
        <div className="rounded border border-border bg-background/50 p-3 space-y-1 text-[11px]">
          <div className="font-mono font-semibold text-amber-300">
            HID Report Descriptor Notes
          </div>
          {profile.hidReportExplanation.map((row) => (
            <div key={row.bytes} className="text-muted-foreground">
              <span className="font-mono text-foreground">{row.bytes}</span> — {row.meaning}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <ElectronicsStudioShell
      lab={labMeta}
      deviceId={deviceId}
      seed={seed}
      compatibility={compatibility}
      sessionSnapshot={sessionSnapshot}
      moduleState={moduleState}
      gpioPins={gpioPins}
      logs={sessionLogs}
      lastError={lastError}
      primaryActionLabel="Simulate Full Enumeration"
      onPrimaryAction={() =>
        void runAction('run-enumeration', {}, `Enumerated ${profile.id} -> CONFIGURED`)
      }
      onSelectDevice={selectDevice}
      onChangeSeed={setSeed}
      onStart={() => void handleStart()}
      onPause={() => void handlePause()}
      onResume={() => void handleResume()}
      onStop={() => void handleStop()}
      onReset={() => void handleReset()}
      onRepeatSeed={(s) => void handleRepeatWithSeed(s)}
      onChallengeValidated={logChallengeValidation}
      mainWorkspace={mainWorkspace}
      inspectorPanel={inspectorPanel}
    />
  );
}
