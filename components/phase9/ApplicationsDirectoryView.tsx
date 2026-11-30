'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AppWindow,
  ArrowRight,
  Cpu,
  Radio,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import type { DeviceId } from '@/types/device';
import { PackageRegistry } from '@/core/virtual-os/applications/PackageRegistry';
import { EnvironmentHeader } from '@/components/shared/EnvironmentHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface VirtualAppDirectoryItem {
  id: string;
  name: string;
  deviceScope: DeviceId | 'both';
  category: 'Protocol Applet' | 'Electronics Utility' | 'Virtual OS App' | 'Investigation Tool';
  description: string;
  capabilityRequired: string;
  href: string;
}

const VIRTUAL_APPLICATIONS: VirtualAppDirectoryItem[] = [
  {
    id: 'app-subghz-analyzer',
    name: 'Sub-GHz Modulation Workbench',
    deviceScope: 'flipper-zero',
    category: 'Protocol Applet',
    description: 'Synthesize ASK/OOK and 2-FSK mathematical waveforms across 315/433.92/868.35/915 MHz bands.',
    capabilityRequired: 'subghz',
    href: '/protocol-lab/subghz',
  },
  {
    id: 'app-nfc-inspector',
    name: 'NFC Tag & NDEF Inspector (13.56 MHz)',
    deviceScope: 'flipper-zero',
    category: 'Protocol Applet',
    description: 'Inspect fictional ISO-14443 memory layouts and synthesize educational NDEF payloads.',
    capabilityRequired: 'nfc',
    href: '/protocol-lab/nfc',
  },
  {
    id: 'app-rfid-decoder',
    name: '125 kHz RFID Waveform Decoder',
    deviceScope: 'flipper-zero',
    category: 'Protocol Applet',
    description: 'Visualize Manchester and Biphase encoding across low-frequency synthetic tags.',
    capabilityRequired: 'rfid-125khz',
    href: '/protocol-lab/rfid',
  },
  {
    id: 'app-gpio-studio',
    name: 'GPIO Pinout & Pull-Resistor Bench',
    deviceScope: 'both',
    category: 'Electronics Utility',
    description: 'Configure pin input/output/floating modes, pull-ups, external button inputs, and LED drive.',
    capabilityRequired: 'gpio',
    href: '/electronics-lab/gpio',
  },
  {
    id: 'app-logic-analyzer',
    name: '4-Channel Bus Logic Analyzer',
    deviceScope: 'flipper-zero',
    category: 'Electronics Utility',
    description: 'Capture and protocol-decode virtual UART, SPI, and I²C serial waveforms.',
    capabilityRequired: 'gpio',
    href: '/electronics-lab/logic-analyzer',
  },
  {
    id: 'app-usb-descriptor',
    name: 'USB Enumeration & Descriptor Explorer',
    deviceScope: 'both',
    category: 'Electronics Utility',
    description: 'Inspect CDC, HID, MSC, and U2F descriptor trees inside simulated host enumeration.',
    capabilityRequired: 'usb',
    href: '/electronics-lab/usb',
  },
  {
    id: 'app-virtual-os',
    name: 'Flipper One Desktop, Shell & Network Studio',
    deviceScope: 'flipper-one',
    category: 'Virtual OS App',
    description: 'Isolated Linux-inspired desktop, allowlisted shell, POSIX VFS permissions, and IPv4/DNS/Firewall topology.',
    capabilityRequired: 'linux-os',
    href: '/network-lab',
  },
  {
    id: 'app-scenario-engine',
    name: 'Multi-System Investigation Scenarios (A–F)',
    deviceScope: 'both',
    category: 'Investigation Tool',
    description: 'Coordinated fault triage missions spanning embedded buses, wireless links, and Linux recovery.',
    capabilityRequired: 'simulation-engine',
    href: '/scenarios',
  },
  {
    id: 'app-sandbox',
    name: 'Isolated Simulation Sandbox',
    deviceScope: 'both',
    category: 'Investigation Tool',
    description: 'Multi-module experimentation chamber with snapshot diffs, deterministic replay, and fault injection.',
    capabilityRequired: 'simulation-engine',
    href: '/sandbox',
  },
  {
    id: 'app-diagnostics',
    name: 'Platform Diagnostics Center',
    deviceScope: 'both',
    category: 'Investigation Tool',
    description: 'Engine health telemetry, active session lifecycle metrics, persistence status, and sanitized logs.',
    capabilityRequired: 'diagnostics',
    href: '/diagnostics',
  },
];

export function ApplicationsDirectoryView() {
  const [deviceFilter, setDeviceFilter] = useState<'all' | DeviceId>('all');
  const packages = useMemo(() => new PackageRegistry().listPackages(), []);

  const visibleApps = useMemo(() => {
    if (deviceFilter === 'all') return VIRTUAL_APPLICATIONS;
    return VIRTUAL_APPLICATIONS.filter(
      (app) => app.deviceScope === 'both' || app.deviceScope === deviceFilter,
    );
  }, [deviceFilter]);

  return (
    <div className="space-y-8">
      <EnvironmentHeader
        title="Virtual Applications & Educational Utilities"
        description="Device-scoped applets, hardware bus analyzers, Flipper One Virtual OS packages, and Phase 9 investigation tools."
        kicker="Ecosystem Directory"
        statusText={`${visibleApps.length} Live Applets · ${packages.length} Virtual OS Packages`}
        actions={
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(['all', 'flipper-zero', 'flipper-one'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setDeviceFilter(filter)}
                className={cn(
                  'rounded border px-3 py-1.5 font-mono cursor-pointer transition-colors',
                  deviceFilter === filter
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {filter === 'all' ? 'All Devices' : filter}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleApps.map((app) => (
          <div
            key={app.id}
            className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-emerald-400">{app.category}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {app.deviceScope}
                </span>
              </div>
              <h2 className="font-display text-base font-semibold text-foreground">{app.name}</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{app.description}</p>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="font-mono text-[11px] text-sky-300 inline-flex items-center gap-1">
                {app.deviceScope === 'flipper-one' ? (
                  <TerminalSquare className="h-3.5 w-3.5" />
                ) : app.category === 'Protocol Applet' ? (
                  <Radio className="h-3.5 w-3.5" />
                ) : (
                  <Cpu className="h-3.5 w-3.5" />
                )}
                <span>cap:{app.capabilityRequired}</span>
              </span>

              <Button asChild size="sm" variant="secondary">
                <Link href={app.href}>
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Flipper One Virtual OS Built-In Packages */}
      <section className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <AppWindow className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-foreground">
              Flipper One Virtual OS Package Registry ({packages.length})
            </h2>
          </div>
          <Link href="/network-lab" className="text-xs text-emerald-400 hover:underline">
            Launch in Virtual OS
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 text-xs">
          {packages.map((pkg) => (
            <div key={pkg.name} className="rounded border border-border bg-background/60 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-foreground">{pkg.name}</span>
                <span className="font-mono text-[10px] text-emerald-400">v{pkg.version}</span>
              </div>
              <div className="font-mono text-[10px] text-sky-300">{pkg.category}</div>
              <p className="text-muted-foreground leading-relaxed">{pkg.summary}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground border-t border-border pt-3">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            All applications execute purely inside browser-isolated simulation boundaries with deterministic state and capability checks.
          </span>
        </div>
      </section>
    </div>
  );
}
